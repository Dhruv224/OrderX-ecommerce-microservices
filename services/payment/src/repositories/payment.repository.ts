import { db } from "../db/index.js";
import { payments, sellerPayouts, refunds, PaymentStatus, PayoutStatus, RefundStatus } from "../db/schema.js";
import { eq } from "drizzle-orm";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const paymentRepository = {
  async findPaymentById(paymentId: string, tx: typeof db | Transaction = db) {
    const results = await tx.select().from(payments).where(eq(payments.id, paymentId)).limit(1);
    return results[0] || null;
  },

  async findPaymentBySessionId(sessionId: string, tx: typeof db | Transaction = db) {
    const results = await tx.select().from(payments).where(eq(payments.providerSessionId, sessionId)).limit(1);
    return results[0] || null;
  },

  async findPaymentByOrderId(orderId: string, tx: typeof db | Transaction = db) {
    const results = await tx.select().from(payments).where(eq(payments.orderId, orderId)).limit(1);
    return results[0] || null;
  },

  async findSellerPayoutByOrderItemId(orderItemId: string, tx: typeof db | Transaction = db) {
    const results = await tx.select().from(sellerPayouts).where(eq(sellerPayouts.orderItemId, orderItemId)).limit(1);
    return results[0] || null;
  },

  async findSellerPayoutsByPaymentId(paymentId: string, tx: typeof db | Transaction = db) {
    return tx.select().from(sellerPayouts).where(eq(sellerPayouts.paymentId, paymentId));
  },

  async createPayment(input: typeof payments.$inferInsert, tx: typeof db | Transaction = db) {
    const results = await tx.insert(payments).values(input).returning();
    return results[0];
  },

  async updatePaymentStatus(paymentId: string, status: PaymentStatus, providerPaymentIntentId?: string, tx: typeof db | Transaction = db) {
    return tx
      .update(payments)
      .set({
        status,
        providerPaymentIntentId: providerPaymentIntentId || undefined,
        updatedAt: new Date()
      })
      .where(eq(payments.id, paymentId))
      .returning();
  },

  async createSellerPayouts(inputs: (typeof sellerPayouts.$inferInsert)[], tx: typeof db | Transaction = db) {
    return tx.insert(sellerPayouts).values(inputs).returning();
  },

  async updateSellerPayoutStatus(payoutId: string, status: PayoutStatus, stripeTransferId?: string, tx: typeof db | Transaction = db) {
    return tx
      .update(sellerPayouts)
      .set({
        status,
        stripeTransferId: stripeTransferId || undefined,
        releaseDate: status === "RELEASED" ? new Date() : undefined,
        updatedAt: new Date()
      })
      .where(eq(sellerPayouts.id, payoutId))
      .returning();
  },

  async updateSellerPayoutsStatusByPaymentId(paymentId: string, status: PayoutStatus, tx: typeof db | Transaction = db) {
    return tx
      .update(sellerPayouts)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(sellerPayouts.paymentId, paymentId))
      .returning();
  },

  async createRefundRecord(input: typeof refunds.$inferInsert, tx: typeof db | Transaction = db) {
    const results = await tx.insert(refunds).values(input).returning();
    return results[0];
  }
};

export default paymentRepository;
