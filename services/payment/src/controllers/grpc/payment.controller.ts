import grpc from "@grpc/grpc-js";
import stripe from "../../lib/stripe.js";
import { CheckoutSessionRequest } from "../../generated/proto/payment/CheckoutSessionRequest.js";
import { CheckoutSessionResponse } from "../../generated/proto/payment/CheckoutSessionResponse.js";
import { OnboardSellerRequest } from "../../generated/proto/payment/OnboardSellerRequest.js";
import { OnboardSellerResponse } from "../../generated/proto/payment/OnboardSellerResponse.js";
import { StripeAccountStatusRequest } from "../../generated/proto/payment/StripeAccountStatusRequest.js";
import { StripeAccountStatusResponse } from "../../generated/proto/payment/StripeAccountStatusResponse.js";
import paymentRepository from "../../repositories/payment.repository.js";

/**
 * gRPC handler to create a Stripe Checkout Session.
 */
export const createCheckoutSession = async (
  call: grpc.ServerUnaryCall<CheckoutSessionRequest, CheckoutSessionResponse>,
  callback: grpc.sendUnaryData<CheckoutSessionResponse>
) => {
  const { orderId, userId, amount, currency, lineItems } = call.request;

  if (!orderId) {
    return callback({
      code: grpc.status.INVALID_ARGUMENT,
      details: "Order ID is required",
    });
  }

  const numericAmount = Number(amount);
  if (isNaN(numericAmount) || numericAmount <= 0) {
    return callback({
      code: grpc.status.INVALID_ARGUMENT,
      details: "Amount must be a valid number greater than 0",
    });
  }

  try {
    console.log(`[PAYMENT SERVICE gRPC] Creating Stripe Checkout Session for Order ${orderId} with amount ${numericAmount}`);

    const stripeLineItems = lineItems && lineItems.length > 0
      ? lineItems.map((item: any) => ({
        price_data: {
          currency: currency || "inr",
          product_data: {
            name: item.name || "Product",
            metadata: {
              orderItemId: item.orderItemId || "",
              sellerId: item.sellerId || "",
              stripeAccountId: item.stripeAccountId || "",
            },
          },
          unit_amount: Math.round((item.price || 0) * 100),
        },
        quantity: item.quantity || 1,
      }))
      : [
        {
          price_data: {
            currency: currency || "inr",
            product_data: {
              name: `Order #${orderId}`,
            },
            unit_amount: Math.round(numericAmount * 100),
          },
          quantity: 1,
        },
      ];

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: stripeLineItems,
      mode: "payment",
      success_url: `http://localhost:3000/success?orderId=${orderId}`,
      cancel_url: `http://localhost:3000/cancel?orderId=${orderId}`,
      metadata: {
        orderId,
        userId: userId || "",
      },
    });

    await paymentRepository.createPayment({
      orderId,
      userId: userId || "",
      totalAmount: numericAmount.toString(),
      currency: currency || "inr",
      status: "PENDING",
      providerSessionId: session.id,
    });

    callback(null, { checkoutUrl: session.url || "" });
  } catch (error: any) {
    console.error("[PAYMENT SERVICE gRPC] Failed to create Stripe Checkout Session:", error);
    callback({
      code: grpc.status.INTERNAL,
      details: error?.message || "Failed to create Stripe Checkout Session",
    });
  }
};

export const onboardSeller = async (
  call: grpc.ServerUnaryCall<OnboardSellerRequest, OnboardSellerResponse>,
  callback: grpc.sendUnaryData<OnboardSellerResponse>
) => {
  const { email, stripeAccountId } = call.request;

  try {
    let finalAccountId = stripeAccountId;

    // 1. Create a new Stripe Connect Express account if one does not exist
    if (!finalAccountId) {
      const account = await stripe.accounts.create({
        type: "express",
        email: email || undefined,
        capabilities: {
          transfers: { requested: true },
        },
      });

      finalAccountId = account.id;
    }

    // 2. Generate Express account onboarding link (fresh single-use link)
    const accountLink = await stripe.accountLinks.create({
      account: finalAccountId,
      refresh_url: `http://localhost:3000/api/auth/connect/onboard`,
      return_url: `http://localhost:3000/api/auth/connect/verify-stripe-status`,
      type: "account_onboarding",
    });

    callback(null, {
      stripeAccountId: finalAccountId,
      onboardingUrl: accountLink.url,
    });
  } catch (error: any) {
    console.error("[PAYMENT SERVICE gRPC] OnboardSeller failed:", error);
    callback({
      code: grpc.status.INTERNAL,
      details: error.message || "Stripe account link generation failed",
    });
  }
};

export const getStripeAccountStatus = async (
  call: grpc.ServerUnaryCall<StripeAccountStatusRequest, StripeAccountStatusResponse>,
  callback: grpc.sendUnaryData<StripeAccountStatusResponse>
) => {
  const { stripeAccountId } = call.request;

  if (!stripeAccountId) {
    return callback({
      code: grpc.status.INVALID_ARGUMENT,
      details: "Stripe Account ID is required",
    });
  }

  try {
    const account = await stripe.accounts.retrieve(stripeAccountId);
    console.log({ account })
    const isVerified = !!(account.details_submitted && account.charges_enabled);

    callback(null, { isVerified });
  } catch (error: any) {
    console.error("[PAYMENT SERVICE gRPC] GetStripeAccountStatus failed:", error);
    callback({
      code: grpc.status.INTERNAL,
      details: error.message || "Failed to retrieve Stripe Connect account details",
    });
  }
};
