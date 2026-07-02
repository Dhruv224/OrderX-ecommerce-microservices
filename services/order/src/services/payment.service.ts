import grpc from "@grpc/grpc-js";
import env from "@config/env.js";
import { paymentClient } from "@clients/payment-client.js";

/**
 * Calls the Payment microservice via gRPC to request a mock payment intent / URL.
 */
export type GrpcLineItem = {
  name: string;
  quantity: number;
  price: number;
};

export type CreateCheckoutSessionUrlInput = {
  orderId: string;
  userId: string;
  amount: number;
  currency?: string;
  lineItems?: GrpcLineItem[];
};

export const createCheckoutSessionUrl = ({
  orderId,
  userId,
  amount,
  currency = "inr",
  lineItems = []
}: CreateCheckoutSessionUrlInput): Promise<string> => {
  return new Promise((resolve, reject) => {
    const metadata = new grpc.Metadata();
    metadata.set("x-internal-token", env.INTERNAL_API_KEY);

    paymentClient.CreateCheckoutSession(
      { orderId, userId, amount, currency, lineItems },
      metadata,
      (err: any, response: any) => {
        if (err) return reject(err);
        resolve(response?.checkoutUrl || "");
      }
    );
  });
};
