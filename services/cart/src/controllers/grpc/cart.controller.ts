import grpc from "@grpc/grpc-js";
import cartService from "@services/cart.service.js";
import { CartRequest } from "../../generated/proto/cart/CartRequest.js";
import { CartResponse } from "../../generated/proto/cart/CartResponse.js";
import { mapCartItemToResponse } from "@utils/mappers/cart.mapper.js";

/**
 * gRPC handler to retrieve a user's active cart items.
 */
export const getCart = async (
  call: grpc.ServerUnaryCall<CartRequest, CartResponse>,
  callback: grpc.sendUnaryData<CartResponse>
) => {
  const { userId } = call.request;

  if (!userId) {
    return callback({
      code: grpc.status.INVALID_ARGUMENT,
      details: "User ID is required",
    });
  }

  try {
    const items = await cartService.getCart(userId);
    const mappedItems = items.map((item) => mapCartItemToResponse(item));

    callback(null, { userId, items: mappedItems });
  } catch (error: any) {
    callback({
      code: grpc.status.INTERNAL,
      details: error?.message || "Failed to retrieve cart items",
    });
  }
};
