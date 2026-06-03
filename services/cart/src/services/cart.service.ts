import cartRepository, { CreateCartItemInput } from "@repositories/cart.repository.js";

const cartService = {
  async getCart(userId: string) {
    return cartRepository.findItemsByUserId(userId);
  },

  async addItem(input: CreateCartItemInput) {
    const results = await cartRepository.upsertItem(input);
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
