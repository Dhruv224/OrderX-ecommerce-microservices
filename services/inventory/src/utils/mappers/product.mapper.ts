import { ProductResponse } from "../../generated/proto/inventory/ProductResponse.js";
import { struct } from "pb-util";

/**
 * Maps a Mongoose Product document to the Protobuf ProductResponse struct format.
 */
export const mapProductToResponse = (product: any): Required<ProductResponse> => {
  const productObj = typeof product.toObject === "function" ? product.toObject() : product;
  const id = product._id ? product._id.toString() : product.id?.toString() || "";

  return {
    productId: id,
    details: struct.encode({
      title: productObj.name,
      price: productObj.price,
      sellerId: productObj.sellerId,
      stock: productObj.stock,
      category: productObj.category,
      description: productObj.description || "No description provided",
    }),
  };
};
