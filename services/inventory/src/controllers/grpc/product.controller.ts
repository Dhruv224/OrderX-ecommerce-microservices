import grpc from "@grpc/grpc-js";
import productService from "@services/product.service.js";
import { mapProductToResponse } from "@utils/mappers/product.mapper.js";
import { ProductsRequest } from "../../generated/proto/inventory/ProductsRequest.js";
import { ProductsResponse } from "../../generated/proto/inventory/ProductsResponse.js";

/**
 * gRPC handler to retrieve product details in bulk.
 * Queries product service and returns mapped responses.
 */
export const getProducts = async (
  call: grpc.ServerUnaryCall<ProductsRequest, ProductsResponse>,
  callback: grpc.sendUnaryData<ProductsResponse>
) => {
  const { productIds } = call.request;

  if (!productIds || productIds.length === 0) {
    return callback(null, { products: [] });
  }

  const products = await productService.getByIds(productIds);
  const mappedProducts = products.map((p) => mapProductToResponse(p));

  callback(null, { products: mappedProducts });
};


