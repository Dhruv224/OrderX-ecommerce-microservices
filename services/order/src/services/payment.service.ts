import grpc from "@grpc/grpc-js";
import env from "@config/env.js";
import { paymentClient } from "@clients/payment-client.js";

/**
 * Calls the Payment microservice via gRPC to request a mock payment intent / URL.
 */
export const createPaymentIntent = (
  orderId: string,
  userId: string,
  amount: number,
  currency: string = "usd"
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const metadata = new grpc.Metadata();
    metadata.set("x-internal-token", env.INTERNAL_API_KEY);

    paymentClient.CreatePaymentIntent(
      { orderId, userId, amount, currency },
      metadata,
      (err: any, response: any) => {
        if (err) return reject(err);
        resolve(response?.clientSecret || "");
      }
    );
  });
};
