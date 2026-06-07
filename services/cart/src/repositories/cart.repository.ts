import { db } from "@/db/index.js";
import { cartItems } from "@/db/schema.js";
import { eq, and, sql } from "drizzle-orm";

export type CreateCartItemInput = {
  userId: string;
  productId: string;
  quantity: number;
  sellerId: string;
};

const cartRepository = {
  async findItemsByUserId(userId: string) {
    return db
      .select()
      .from(cartItems)
      .where(eq(cartItems.userId, userId));
  },

  async findItem(userId: string, productId: string) {
    const results = await db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)))
      .limit(1);
    return results[0] || null;
  },

  async upsertItem(input: CreateCartItemInput) {
    const { userId, productId, quantity, sellerId } = input;

    return db
      .insert(cartItems)
      .values({
        userId,
        productId,
        quantity,
        sellerId,
      })
      .onConflictDoUpdate({
        target: [cartItems.userId, cartItems.productId],
        set: {
          quantity: sql`${cartItems.quantity} + excluded.quantity`,
          updatedAt: sql`now()`,
        },
      })
      .returning();
  },

  async updateItemQuantity(userId: string, productId: string, quantity: number) {
    return db
      .update(cartItems)
      .set({ quantity, updatedAt: new Date() })
      .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)))
      .returning();
  },

  async deleteItem(userId: string, productId: string) {
    return db
      .delete(cartItems)
      .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)))
      .returning();
  },

  async clearCart(userId: string) {
    return db
      .delete(cartItems)
      .where(eq(cartItems.userId, userId))
      .returning();
  },
};

export default cartRepository;
