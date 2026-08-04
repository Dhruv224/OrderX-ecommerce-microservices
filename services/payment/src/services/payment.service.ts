import stripe from "../lib/stripe.js";
import paymentRepository from "../repositories/payment.repository.js";
import { db } from "../db/index.js";
import { rabbitmq } from "../lib/rabbitMq.js";
import { ECOM_EXCHANGE, PAYMENT_ROUTING_KEYS } from "../constants/index.js";

const paymentService = {
  /**
   * Processes a successful Stripe checkout session.
   * Updates DB payment status to COMPLETED, creates seller payout ledgers,
   * and publishes the PAYMENT_COMPLETED event via RabbitMQ for the Saga.
   */
  async processCompletedCheckout(session: any) {
    const paymentIntentId = session.payment_intent;

    // 1. Fetch payment record
    const paymentRecord = await paymentRepository.findPaymentBySessionId(session.id);
    if (!paymentRecord) throw new Error("Payment record not found");

    // 2. Fetch line items from Stripe session (with product details expanded to get metadata)
    const lineItems = await stripe.checkout.sessions.listLineItems(session.id, {
      expand: ["data.price.product"],
    });

    const commissionPercentage = Number(process.env.DEFAULT_COMMISSION_PERCENTAGE || 0);
    const multiplier = commissionPercentage / 100;

    const payoutInputs: any[] = [];

    // 3. Extract split payout specifications from expanded product metadata
    for (const item of lineItems.data) {
      const product = item.price?.product as any;
      const orderItemId = product?.metadata?.orderItemId;
      const sellerId = product?.metadata?.sellerId;
      const stripeAccountId = product?.metadata?.stripeAccountId;
      const rawAmount = item.amount_total / 100;

      const commission = rawAmount * multiplier;
      const netPayout = rawAmount - commission;

      if (orderItemId && sellerId && stripeAccountId) {
        payoutInputs.push({
          paymentId: paymentRecord.id,
          orderItemId: orderItemId,
          sellerId: sellerId,
          stripeAccountId: stripeAccountId,
          rawAmount: rawAmount.toString(),
          commissionPercentage: commissionPercentage.toString(),
          commissionDeducted: commission.toString(),
          netPayoutAmount: netPayout.toString(),
          status: "PENDING",
        });
      }
    }

    // 4. Update Database Transaction
    await db.transaction(async (tx) => {
      await paymentRepository.updatePaymentStatus(paymentRecord.id, "COMPLETED", paymentIntentId, tx);

      if (payoutInputs.length > 0) {
        await paymentRepository.createSellerPayouts(payoutInputs, tx);
      }
    });

    // 5. Publish PAYMENT_COMPLETED event to RabbitMQ
    try {
      await rabbitmq.publish(
        ECOM_EXCHANGE,
        PAYMENT_ROUTING_KEYS.PAYMENT_COMPLETED,
        {
          paymentId: paymentRecord.id,
          orderId: paymentRecord.orderId,
          sessionId: session.id,
          paymentIntentId,
          amount: paymentRecord.totalAmount,
          currency: paymentRecord.currency,
          status: "COMPLETED",
          timestamp: new Date().toISOString(),
        }
      );
      console.log(`[PAYMENT SERVICE] Published PAYMENT_COMPLETED for order ${paymentRecord.orderId}`);
    } catch (publishErr) {
      console.error("[PAYMENT SERVICE] Failed to publish PAYMENT_COMPLETED event:", publishErr);
    }
  },

  /**
   * Processes a failed checkout session or expired session.
   * Updates payment record status to FAILED and publishes PAYMENT_FAILED event.
   */
  async processFailedCheckout(session: any, reason?: string) {
    const paymentRecord = await paymentRepository.findPaymentBySessionId(session.id);
    if (!paymentRecord) throw new Error("Payment record not found");

    await paymentRepository.updatePaymentStatus(paymentRecord.id, "FAILED");

    try {
      await rabbitmq.publish(
        ECOM_EXCHANGE,
        PAYMENT_ROUTING_KEYS.PAYMENT_FAILED,
        {
          paymentId: paymentRecord.id,
          orderId: paymentRecord.orderId,
          sessionId: session.id,
          reason: reason || "Checkout session failed or expired",
          status: "FAILED",
          timestamp: new Date().toISOString(),
        }
      );
      console.log(`[PAYMENT SERVICE] Published PAYMENT_FAILED for order ${paymentRecord.orderId}`);
    } catch (publishErr) {
      console.error("[PAYMENT SERVICE] Failed to publish PAYMENT_FAILED event:", publishErr);
    }
  },

  /**
   * Processes an item refund (Saga compensating transaction).
   * Issues a Stripe refund and publishes PAYMENT_REFUNDED event.
   */
  async refundItem(orderItemId: string) {
    const payout = await paymentRepository.findSellerPayoutByOrderItemId(orderItemId);
    if (!payout) throw new Error("Seller payout ledger not found");

    const payment = await paymentRepository.findPaymentById(payout.paymentId);
    if (!payment || !payment.providerPaymentIntentId) {
      throw new Error("Associated payment intent not found");
    }

    // 1. Invoke External Stripe API Call (outside database transaction)
    const refundAmountCents = Math.round(Number(payout.rawAmount) * 100);
    const stripeRefund = await stripe.refunds.create({
      payment_intent: payment.providerPaymentIntentId,
      amount: refundAmountCents,
    });

    // 2. Update DB ledger
    await db.transaction(async (tx) => {
      await paymentRepository.updateSellerPayoutStatus(payout.id, "REVERSED", undefined, tx);

      await paymentRepository.createRefundRecord({
        paymentId: payout.paymentId,
        amount: payout.rawAmount,
        status: "SUCCESS",
        stripeRefundId: stripeRefund.id,
      }, tx);
    });

    // 3. Publish PAYMENT_REFUNDED event to RabbitMQ
    try {
      await rabbitmq.publish(
        ECOM_EXCHANGE,
        PAYMENT_ROUTING_KEYS.PAYMENT_REFUNDED,
        {
          paymentId: payout.paymentId,
          orderItemId,
          refundId: stripeRefund.id,
          amount: payout.rawAmount,
          timestamp: new Date().toISOString(),
        }
      );
      console.log(`[PAYMENT SERVICE] Published PAYMENT_REFUNDED for orderItemId ${orderItemId}`);
    } catch (publishErr) {
      console.error("[PAYMENT SERVICE] Failed to publish PAYMENT_REFUNDED event:", publishErr);
    }
  },

  /**
   * Releases seller funds from escrow via Stripe Transfer once return window passes.
   */
  async releaseSellerEscrow(orderItemId: string) {
    const payout = await paymentRepository.findSellerPayoutByOrderItemId(orderItemId);
    if (!payout) throw new Error("Seller payout record not found");

    if (payout.status === "RELEASED") {
      console.log(`[PAYMENT SERVICE] Escrow already released for orderItemId ${orderItemId}. Skipping duplicate transfer.`);
      return;
    }

    const payment = await paymentRepository.findPaymentById(payout.paymentId);
    if (!payment) {
      throw new Error(`Associated payment record not found for payout ${payout.id}`);
    }

    if (!payment.providerPaymentIntentId) {
      throw new Error(`Payment record ${payment.id} does not have a providerPaymentIntentId`);
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(payment.providerPaymentIntentId, {
      expand: ["latest_charge.balance_transaction"],
    });

    const latestCharge = paymentIntent.latest_charge as any;
    const balanceTx = latestCharge?.balance_transaction;
    const sourceTransaction = latestCharge?.id || balanceTx?.source;

    let transferAmountCents: number;
    let transferCurrency: string;

    if (balanceTx && balanceTx.exchange_rate) {
      const exchangeRate = Number(balanceTx.exchange_rate);
      transferAmountCents = Math.round(Number(payout.netPayoutAmount) * exchangeRate * 100);
      transferCurrency = (balanceTx.currency || "usd").toLowerCase();
      console.log(`[PAYMENT SERVICE] Calculated seller transfer: ${transferAmountCents} cents (${transferCurrency}) using Day-1 exchange rate ${exchangeRate}`);
    } else if (balanceTx && balanceTx.amount && Number(payment.totalAmount) > 0) {
      const payoutRatio = Number(payout.netPayoutAmount) / Number(payment.totalAmount);
      transferAmountCents = Math.round(balanceTx.amount * payoutRatio);
      transferCurrency = (balanceTx.currency || "usd").toLowerCase();
      console.log(`[PAYMENT SERVICE] Calculated seller transfer: ${transferAmountCents} cents (${transferCurrency}) using payout ratio ${payoutRatio}`);
    } else {
      throw new Error(`Stripe balance transaction data missing or invalid for payment ${payment.providerPaymentIntentId}`);
    }

    const sellerStripeAccountId = payout.stripeAccountId;

    const transfer = await stripe.transfers.create({
      amount: transferAmountCents,
      currency: transferCurrency,
      destination: sellerStripeAccountId,
      source_transaction: sourceTransaction || undefined,
    });

    await paymentRepository.updateSellerPayoutStatus(payout.id, "RELEASED", transfer.id);
  },

  /**
   * Processes a full order refund for all items at once.
   * Issues a single Stripe refund call and atomically updates DB ledgers.
   */
  async refundFullOrder(orderId: string) {
    const payment = await paymentRepository.findPaymentByOrderId(orderId);
    if (!payment || !payment.providerPaymentIntentId) {
      throw new Error(`Associated payment record or intent not found for order ${orderId}`);
    }

    const payouts = await paymentRepository.findSellerPayoutsByPaymentId(payment.id);
    const activePayouts = payouts.filter((p) => p.status === "PENDING");

    if (activePayouts.length === 0) {
      console.log(`[PAYMENT SERVICE] No pending payouts to refund for order ${orderId}`);
      return;
    }

    const totalRefundAmount = activePayouts.reduce((sum, p) => sum + Number(p.rawAmount), 0);
    const refundAmountCents = Math.round(totalRefundAmount * 100);

    // 1. Invoke External Stripe API Call for full refund
    const stripeRefund = await stripe.refunds.create({
      payment_intent: payment.providerPaymentIntentId,
      amount: refundAmountCents,
    });

    // 2. Update DB ledgers in an atomic transaction
    await db.transaction(async (tx) => {
      await paymentRepository.updatePaymentStatus(payment.id, "REFUNDED", undefined, tx);
      await paymentRepository.updateSellerPayoutsStatusByPaymentId(payment.id, "REVERSED", tx);

      await paymentRepository.createRefundRecord(
        {
          paymentId: payment.id,
          amount: totalRefundAmount.toString(),
          status: "SUCCESS",
          stripeRefundId: stripeRefund.id,
        },
        tx
      );
    });

    // 3. Publish PAYMENT_REFUNDED event to RabbitMQ
    try {
      await rabbitmq.publish(
        ECOM_EXCHANGE,
        PAYMENT_ROUTING_KEYS.PAYMENT_REFUNDED,
        {
          paymentId: payment.id,
          orderId,
          refundId: stripeRefund.id,
          amount: totalRefundAmount.toString(),
          timestamp: new Date().toISOString(),
        }
      );
      console.log(`[PAYMENT SERVICE] Published PAYMENT_REFUNDED for full order ${orderId}`);
    } catch (publishErr) {
      console.error("[PAYMENT SERVICE] Failed to publish PAYMENT_REFUNDED event:", publishErr);
    }
  },
};

export default paymentService;
