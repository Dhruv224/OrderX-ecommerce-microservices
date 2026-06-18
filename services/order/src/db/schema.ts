import { pgTable, uuid, varchar, decimal, timestamp, integer } from "drizzle-orm/pg-core";
import { OrderStatus, OrderItemStatus } from "../types/status.js";

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull(),
  status: varchar("status", { length: 50 }).$type<OrderStatus>().notNull().default(OrderStatus.PENDING),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: varchar("product_id", { length: 255 }).notNull(),
  quantity: integer("quantity").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  sellerId: varchar("seller_id", { length: 255 }).notNull(),
  status: varchar("status", { length: 50 }).$type<OrderItemStatus>().notNull().default(OrderItemStatus.PENDING),
});
