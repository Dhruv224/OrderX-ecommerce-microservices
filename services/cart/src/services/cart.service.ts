import cartRepository from "@repositories/cart.repository.js";
import { getProducts } from "@services/inventory.service.js";
import { struct } from "pb-util";

interface ProductDetails {
  title?: string;
  price?: number;
  sellerId?: string;
  stock?: number;
  category?: string;
  description?: string;
}

const cartService = {
  async getCart(userId: string) {
    return cartRepository.findItemsByUserId(userId);
  },

  async addItem(input: { userId: string; productId: string; quantity: number }) {
    // 1. Fetch latest product details from Inventory service via gRPC
    const products = await getProducts([input.productId]);

    if (!products || products.length === 0) {
      throw new Error("Product not found");
    }

    const product = products[0];
    const details = struct.decode(product.details as any) as ProductDetails;
    const stock = typeof details.stock === "number" ? details.stock : 0;
    const sellerId = details.sellerId;

    console.log({ products: JSON.stringify(details, null, 4) })

    if (!sellerId) {
      throw new Error("Product seller details are missing");
    }

    // 2. Fetch existing item in the user's cart (if any) to calculate target quantity
    const existingItem = await cartRepository.findItem(input.userId, input.productId);
    const existingQuantity = existingItem ? existingItem.quantity : 0;
    const targetQuantity = existingQuantity + input.quantity;

    // 3. Validate stock status against target quantity
    if (stock === 0) {
      throw new Error("Product is out of stock");
    }
    if (stock < targetQuantity) {
      if (existingQuantity > 0) {
        throw new Error(`Insufficient stock. You already have ${existingQuantity} in your cart, and only ${stock} units are available in total.`);
      } else {
        throw new Error(`Insufficient stock. Only ${stock} units available.`);
      }
    }

    // 4. Save to database using authentic sellerId
    const results = await cartRepository.upsertItem({
      userId: input.userId,
      productId: input.productId,
      quantity: input.quantity,
      sellerId,
    });
    return results[0];
  },

  async updateItem(userId: string, productId: string, quantity: number) {
    const results = await cartRepository.updateItemQuantity(userId, productId, quantity);
    return results[0];
  },

  async removeItem(userId: string, productId: string) {
    const results = await cartRepository.deleteItem(userId, productId);
    return results[0];
  },

  async clearCart(userId: string) {
    return cartRepository.clearCart(userId);
  },
};

export default cartService;
