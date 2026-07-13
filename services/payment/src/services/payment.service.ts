import stripe from "../lib/stripe.js";
import paymentRepository from "../repositories/payment.repository.js";
import { db } from "../db/index.js";

const paymentService = {
  async processCompletedCheckout(session: any) {
    const paymentIntentId = session.payment_intent;

    // 1. Fetch payment record
    const paymentRecord = await paymentRepository.findPaymentBySessionId(session.id);
    if (!paymentRecord) throw new Error("Payment record not found");

    // 2. Fetch line items from stripe session (with product details expanded to get metadata)
    const lineItems = await stripe.checkout.sessions.listLineItems(session.id, {
      expand: ["data.price.product"],
    });

    const commissionPercentage = Number(process.env.DEFAULT_COMMISSION_PERCENTAGE || 0);
    const multiplier = commissionPercentage / 100;

    const payoutInputs: any[] = [];

    // 3. Extract split payout specifications from the expanded product metadata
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

    await db.transaction(async (tx) => {
      await paymentRepository.updatePaymentStatus(paymentRecord.id, "COMPLETED", paymentIntentId, tx);

      if (payoutInputs.length > 0) {
        await paymentRepository.createSellerPayouts(payoutInputs, tx);
      }
    });
  },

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

    await db.transaction(async (tx) => {
      await paymentRepository.updateSellerPayoutStatus(payout.id, "REVERSED", undefined, tx);

      await paymentRepository.createRefundRecord({
        paymentId: payout.paymentId,
        amount: payout.rawAmount,
        status: "SUCCESS",
        stripeRefundId: stripeRefund.id,
      }, tx);
    });
  },

  async releaseSellerEscrow(orderItemId: string) {
    const payout = await paymentRepository.findSellerPayoutByOrderItemId(orderItemId);
    if (!payout) throw new Error("Seller payout record not found");

    const sellerStripeAccountId = payout.stripeAccountId;

    const transferAmountCents = Math.round(Number(payout.netPayoutAmount) * 100);
    const transfer = await stripe.transfers.create({
      amount: transferAmountCents,
      currency: "inr",
      destination: sellerStripeAccountId,
      source_transaction: payout.paymentId
    });

    await paymentRepository.updateSellerPayoutStatus(payout.id, "RELEASED", transfer.id);
  }
};

export default paymentService;
