import { pgTable, uuid, varchar, integer, decimal, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const cartItems = pgTable(
  "cart",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: varchar("user_id", { length: 255 }).notNull(),
    productId: varchar("product_id", { length: 255 }).notNull(),
    quantity: integer("quantity").notNull().default(1),
    sellerId: varchar("seller_id", { length: 255 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("user_product_unique_idx").on(table.userId, table.productId),
  ]
);
