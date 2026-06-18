import { CartItem } from "../../generated/proto/cart/CartItem.js";

interface DbCartItem {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  sellerId: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Maps a database cart item row to the gRPC CartItem response structure.
 */
export function mapCartItemToResponse(item: DbCartItem): CartItem {
  return {
    id: item.id,
    productId: item.productId,
    quantity: item.quantity,
    sellerId: item.sellerId,
  };
}
