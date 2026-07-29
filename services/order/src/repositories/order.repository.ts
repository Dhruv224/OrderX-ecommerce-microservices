import { db } from "@/db/index.js";
import { orders, orderItems } from "@/db/schema.js";
import { eq, and } from "drizzle-orm";
import { OrderStatus, OrderItemStatus } from "@/types/status.js";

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
  async createOrder(input: CreateOrderInput) {
    const results = await db.insert(orders).values(input).returning();
    return results[0];
  },

  async createOrderItems(input: CreateOrderItemInput[]) {
    return db.insert(orderItems).values(input).returning();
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

  async findOrderById(orderId: string) {
    const rows = await db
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

  async findOrderItemsByOrderId(orderId: string) {
    return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  },

  async findOrderItemById(itemId: string) {
    const results = await db.select().from(orderItems).where(eq(orderItems.id, itemId)).limit(1);
    return results[0] || null;
  },

  async findOrderItemsBySellerId(sellerId: string) {
    return db.select().from(orderItems).where(eq(orderItems.sellerId, sellerId));
  },

  async updateOrderItemStatus(itemId: string, status: OrderItemStatus) {
    return db
      .update(orderItems)
      .set({ status })
      .where(eq(orderItems.id, itemId))
      .returning();
  },

  async updateOrderStatus(orderId: string, status: OrderStatus) {
    return db
      .update(orders)
      .set({ status, updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .returning();
  },

  async updateAllOrderItemsStatusByOrderId(orderId: string, status: OrderItemStatus) {
    return db
      .update(orderItems)
      .set({ status })
      .where(eq(orderItems.orderId, orderId))
      .returning();
  },
};

export default orderRepository;
