import { db } from "@/db/index.js";
import { orders, orderItems, outboxEvents } from "@/db/schema.js";
import { eq, asc } from "drizzle-orm";
import { OrderStatus, OrderItemStatus } from "@/types/status.js";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type CreateOrderInput = {
  userId: string;
  totalPrice: string;
  status?: OrderStatus;
};

export type CreateOrderItemInput = {
  orderId: string;
  productId: string;
  quantity: number;
  price: string;
  sellerId: string;
  status?: OrderItemStatus;
};

const orderRepository = {
  async createOrder(input: CreateOrderInput, tx: typeof db | Transaction = db) {
    const results = await tx.insert(orders).values(input).returning();
    return results[0];
  },

  async createOrderItems(input: CreateOrderItemInput[], tx: typeof db | Transaction = db) {
    return tx.insert(orderItems).values(input).returning();
  },

  async findOrdersByUserId(userId: string) {
    const rows = await db
      .select({
        order: orders,
        item: orderItems,
      })
      .from(orders)
      .leftJoin(orderItems, eq(orders.id, orderItems.orderId))
      .where(eq(orders.userId, userId));

    const orderMap = new Map<string, any>();
    for (const row of rows) {
      const orderId = row.order.id;
      if (!orderMap.has(orderId)) {
        orderMap.set(orderId, {
          ...row.order,
          items: [],
        });
      }
      if (row.item) {
        orderMap.get(orderId).items.push(row.item);
      }
    }
    return Array.from(orderMap.values());
  },

  async findOrderById(orderId: string, tx: typeof db | Transaction = db) {
    const rows = await tx
      .select({
        order: orders,
        item: orderItems,
      })
      .from(orders)
      .leftJoin(orderItems, eq(orders.id, orderItems.orderId))
      .where(eq(orders.id, orderId));

    if (rows.length === 0) return null;

    const order = {
      ...rows[0].order,
      items: [] as any[],
    };

    for (const row of rows) {
      if (row.item) {
        order.items.push(row.item);
      }
    }

    return order;
  },

  async findOrderItemsByOrderId(orderId: string, tx: typeof db | Transaction = db) {
    return tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  },

  async findOrderItemById(itemId: string, tx: typeof db | Transaction = db) {
    const results = await tx.select().from(orderItems).where(eq(orderItems.id, itemId)).limit(1);
    return results[0] || null;
  },

  async findOrderItemsBySellerId(sellerId: string) {
    return db.select().from(orderItems).where(eq(orderItems.sellerId, sellerId));
  },

  async updateOrderItemStatus(itemId: string, status: OrderItemStatus, tx: typeof db | Transaction = db) {
    return tx
      .update(orderItems)
      .set({ status })
      .where(eq(orderItems.id, itemId))
      .returning();
  },

  async updateOrderStatus(orderId: string, status: OrderStatus, tx: typeof db | Transaction = db) {
    return tx
      .update(orders)
      .set({ status, updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .returning();
  },

  async updateAllOrderItemsStatusByOrderId(orderId: string, status: OrderItemStatus, tx: typeof db | Transaction = db) {
    return tx
      .update(orderItems)
      .set({ status })
      .where(eq(orderItems.orderId, orderId))
      .returning();
  },

  async createOutboxEvent(
    input: {
      aggregateType: string;
      aggregateId: string;
      eventType: string;
      payload: any;
    },
    tx: typeof db | Transaction = db
  ) {
    const results = await tx.insert(outboxEvents).values(input).returning();
    return results[0];
  },

  async findPendingOutboxEvents(limitCount = 50, tx: typeof db | Transaction = db) {
    return tx
      .select()
      .from(outboxEvents)
      .where(eq(outboxEvents.status, "PENDING"))
      .orderBy(asc(outboxEvents.createdAt))
      .limit(limitCount);
  },

  async updateOutboxEventStatus(
    id: string,
    status: "PENDING" | "PROCESSING" | "PUBLISHED" | "FAILED",
    retryCount?: number,
    tx: typeof db | Transaction = db
  ) {
    return tx
      .update(outboxEvents)
      .set({
        status,
        retryCount: retryCount !== undefined ? retryCount : undefined,
        processedAt: status === "PUBLISHED" ? new Date() : undefined,
      })
      .where(eq(outboxEvents.id, id))
      .returning();
  },
};

export default orderRepository;
