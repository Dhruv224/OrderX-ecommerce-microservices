import grpc from "@grpc/grpc-js";
import env from "@config/env.js";
import { inventoryClient } from "@clients/inventory-client.js";
import { ProductResponse } from "../generated/proto/inventory/ProductResponse.js";

/**
 * Service method to query the Inventory microservice via gRPC to retrieve product details.
 */
export const getProducts = (productIds: string[]): Promise<ProductResponse[]> => {
  return new Promise((resolve, reject) => {
    const metadata = new grpc.Metadata();
    metadata.set("x-internal-token", env.INTERNAL_API_KEY);

    inventoryClient.GetProducts({ productIds }, metadata, (err: any, response: any) => {
      if (err) return reject(err);
      resolve(response.products || []);
    });
  });
};
