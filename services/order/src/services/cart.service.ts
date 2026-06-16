import grpc from "@grpc/grpc-js";
import env from "@config/env.js";
import { cartClient } from "@clients/cart-client.js";
import { CartItem } from "../generated/proto/cart/CartItem.js";

/**
 * Queries the Cart microservice via gRPC to retrieve user's active cart items.
 */
export const getCart = (userId: string): Promise<CartItem[]> => {
  return new Promise((resolve, reject) => {
    const metadata = new grpc.Metadata();
    metadata.set("x-internal-token", env.INTERNAL_API_KEY);

    cartClient.GetCart({ userId }, metadata, (err: any, response: any) => {
      if (err) return reject(err);
      resolve(response?.items || []);
    });
  });
};
