import grpc from "@grpc/grpc-js";
import { PaymentIntentRequest } from "../../generated/proto/payment/PaymentIntentRequest.js";
import { PaymentIntentResponse } from "../../generated/proto/payment/PaymentIntentResponse.js";

/**
 * gRPC handler to create a mock payment intent.
 */
export const createPaymentIntent = async (
  call: grpc.ServerUnaryCall<PaymentIntentRequest, PaymentIntentResponse>,
  callback: grpc.sendUnaryData<PaymentIntentResponse>
) => {
  const { orderId, amount } = call.request;

  if (!orderId) {
    return callback({
      code: grpc.status.INVALID_ARGUMENT,
      details: "Order ID is required",
    });
  }

  try {
    console.log(`[PAYMENT SERVICE gRPC] Creating mock payment intent for Order ${orderId} with amount ${amount}`);
    
    // Return a dummy checkout URL inside clientSecret
    const dummyUrl = `https://mock-payments.orderx.com/pay/mock_secret_for_order_${orderId}`;
    
    callback(null, { clientSecret: dummyUrl });
  } catch (error: any) {
    callback({
      code: grpc.status.INTERNAL,
      details: error?.message || "Failed to create payment intent",
    });
  }
};
