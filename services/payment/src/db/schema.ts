import { pgTable, uuid, varchar, decimal, timestamp, pgEnum } from "drizzle-orm/pg-core";

export const paymentStatusEnum = pgEnum("payment_status", [
  "PENDING",
  "COMPLETED",
  "FAILED",
  "REFUNDED",
  "PARTIALLY_REFUNDED"
]);

export const payoutStatusEnum = pgEnum("payout_status", [
  "PENDING",
  "RELEASED",
  "REVERSED"
]);

export const refundStatusEnum = pgEnum("refund_status", [
  "SUCCESS",
  "FAILED"
]);

export type PaymentStatus = (typeof paymentStatusEnum.enumValues)[number];
export type PayoutStatus = (typeof payoutStatusEnum.enumValues)[number];
export type RefundStatus = (typeof refundStatusEnum.enumValues)[number];

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull(),
  userId: varchar("user_id", { length: 255 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 10 }).default("inr").notNull(),
  status: paymentStatusEnum("status").default("PENDING").notNull(),
  providerSessionId: varchar("provider_session_id", { length: 255 }).notNull(),
  providerPaymentIntentId: varchar("provider_payment_intent_id", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const sellerPayouts = pgTable("seller_payouts", {
  id: uuid("id").defaultRandom().primaryKey(),
  paymentId: uuid("payment_id")
    .notNull()
    .references(() => payments.id, { onDelete: "cascade" }),
  orderItemId: uuid("order_item_id").notNull(),
  sellerId: varchar("seller_id", { length: 255 }).notNull(),
  stripeAccountId: varchar("stripe_account_id", { length: 255 }).notNull(), // Embedded Connect ID
  rawAmount: decimal("raw_amount", { precision: 10, scale: 2 }).notNull(),
  commissionPercentage: decimal("commission_percentage", { precision: 5, scale: 2 }).notNull(),
  commissionDeducted: decimal("commission_deducted", { precision: 10, scale: 2 }).notNull(),
  netPayoutAmount: decimal("net_payout_amount", { precision: 10, scale: 2 }).notNull(),
  status: payoutStatusEnum("status").default("PENDING").notNull(),
  stripeTransferId: varchar("stripe_transfer_id", { length: 255 }),
  releaseDate: timestamp("release_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const refunds = pgTable("refunds", {
  id: uuid("id").defaultRandom().primaryKey(),
  paymentId: uuid("payment_id")
    .notNull()
    .references(() => payments.id, { onDelete: "cascade" }),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: refundStatusEnum("status").default("SUCCESS").notNull(),
  stripeRefundId: varchar("stripe_refund_id", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
