import grpc from "@grpc/grpc-js";
import stripe from "../../lib/stripe.js";
import { CheckoutSessionRequest } from "../../generated/proto/payment/CheckoutSessionRequest.js";
import { CheckoutSessionResponse } from "../../generated/proto/payment/CheckoutSessionResponse.js";

/**
 * gRPC handler to create a Stripe Checkout Session.
 */
export const createCheckoutSession = async (
  call: grpc.ServerUnaryCall<CheckoutSessionRequest, CheckoutSessionResponse>,
  callback: grpc.sendUnaryData<CheckoutSessionResponse>
) => {
  const { orderId, userId, amount, currency, lineItems } = call.request;

  console.log("Recieved Request on to Payment service", call.request);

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

    console.log({ session: JSON.stringify(session, null, 2) })

    callback(null, { checkoutUrl: session.url || "" });
  } catch (error: any) {
    console.error("[PAYMENT SERVICE gRPC] Failed to create Stripe Checkout Session:", error);
    callback({
      code: grpc.status.INTERNAL,
      details: error?.message || "Failed to create Stripe Checkout Session",
    });
  }
};
