import orderRepository from "@repositories/order.repository.js";
import { HttpError } from "@utils/http-error.js";
import { OrderStatus, OrderItemStatus } from "@/types/status.js";
import { getCart } from "./cart.service.js";
import { getProducts } from "./inventory.service.js";
import { struct } from "pb-util";
import { createCheckoutSessionUrl } from "./payment.service.js";
import { authClient } from "./auth.service.js";
import { db } from "@/db/index.js";
import { rabbitmq } from "@/lib/rabbitMq.js";
import { ECOM_EXCHANGE, ORDER_ROUTING_KEYS } from "../constants/index.js";

const orderService = {
  async checkout(userId: string) {
    // 1. Fetch current cart items from Cart microservice via gRPC
    const cartItems = await getCart(userId);
    if (!cartItems || cartItems.length === 0) {
      throw new HttpError("Cannot checkout an empty cart", 400);
    }

    // 2. Fetch latest product details from Inventory microservice via gRPC
    const productIds = cartItems
      .map((item) => item.productId)
      .filter((id): id is string => typeof id === "string");

    const products = await getProducts(productIds);
    const productMap = new Map<string, typeof products[number]>();
    for (const p of products) {
      if (p.productId) {
        productMap.set(p.productId, p);
      }
    }

    const orderItemsData = [];
    let totalPrice = 0;

    // 3. Validate pricing and stock status
    for (const item of cartItems) {
      if (!item.productId) {
        throw new HttpError("Invalid cart item: missing product ID", 400);
      }
      const productId = item.productId;

      const product = productMap.get(productId);
      if (!product) {
        throw new HttpError(`Product ${productId} no longer exists in inventory`, 404);
      }

      // Decode details Struct
      const details = struct.decode(product.details as any) as {
        price?: number;
        stock?: number;
        sellerId?: string;
        title?: string;
      };

      const price = typeof details.price === "number" ? details.price : 0;
      const stock = typeof details.stock === "number" ? details.stock : 0;
      const sellerId = details.sellerId || item.sellerId;
      const title = details.title || "";

      if (!sellerId) {
        throw new HttpError(`Missing seller details for product ${title}`, 400);
      }

      const quantity = typeof item.quantity === "number" ? item.quantity : 0;
      if (quantity <= 0) {
        throw new HttpError(`Invalid quantity for product ${title}`, 400);
      }

      if (stock < quantity) {
        throw new HttpError(
          `Insufficient stock for ${title}. Available: ${stock}, Requested: ${quantity}`,
          400
        );
      }

      totalPrice += price * quantity;

      orderItemsData.push({
        productId,
        quantity,
        price: price.toFixed(2),
        sellerId,
        status: OrderItemStatus.PENDING,
      });
    }

    // 4. Save Order record in PENDING state
    const order = await orderRepository.createOrder({
      userId,
      totalPrice: totalPrice.toFixed(2),
      status: OrderStatus.PENDING,
    });

    if (!order || !order.id) {
      throw new HttpError("Failed to create order in database", 500);
    }

    // 5. Save Order Items records
    const orderItemInputs = orderItemsData.map((item) => ({
      ...item,
      orderId: order.id,
    }));

    const savedItems = await orderRepository.createOrderItems(orderItemInputs);

    const sellerIds = Array.from(new Set(savedItems.map((item) => item.sellerId)));
    const sellerAccountsMap = await authClient.getSellersByIds(sellerIds);

    const grpcLineItems = savedItems.map((item) => {
      const product = productMap.get(item.productId);
      const details = product
        ? (struct.decode(product.details as any) as { title?: string; price?: number })
        : {};

      const sellerInfo = sellerAccountsMap[item.sellerId] || {};
      const stripeAccountId = sellerInfo.stripeAccountId || "";

      return {
        name: details.title || "Product",
        quantity: item.quantity,
        price: Number(item.price),
        orderItemId: item.id,
        sellerId: item.sellerId,
        stripeAccountId,
      };
    });

    // Request Stripe Checkout URL via gRPC payment service
    let checkoutUrl = "";
    try {
      checkoutUrl = await createCheckoutSessionUrl({
        orderId: order.id,
        userId,
        amount: totalPrice,
        currency: "inr",
        lineItems: grpcLineItems,
      });
    } catch (error) {
      console.error("[ORDER SERVICE] Failed to generate Stripe Checkout URL:", error);
    }

    return {
      ...order,
      items: savedItems,
      checkoutUrl,
    };
  },

  async getUserOrders(userId: string) {
    return orderRepository.findOrdersByUserId(userId);
  },

  async getOrderById(orderId: string, userId: string) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) {
      throw new HttpError("Order not found", 404);
    }
    // Auth check: order must belong to user
    if (order.userId !== userId) {
      throw new HttpError("Forbidden: You do not own this order", 403);
    }

    return order;
  },

  async getSellerOrderItems(sellerId: string) {
    return orderRepository.findOrderItemsBySellerId(sellerId);
  },

  async updateShipmentStatus(itemId: string, sellerId: string, status: string) {
    if (
      status !== OrderItemStatus.SHIPPED &&
      status !== OrderItemStatus.DELIVERED &&
      status !== OrderItemStatus.CANCELLED
    ) {
      throw new HttpError("Invalid status. Must be SHIPPED, DELIVERED, or CANCELLED", 400);
    }

    const item = await orderRepository.findOrderItemById(itemId);
    if (!item) {
      throw new HttpError("Order item not found", 404);
    }

    // Auth check: item must belong to the seller
    if (item.sellerId !== sellerId) {
      throw new HttpError("Forbidden: You are not the seller of this item", 403);
    }

    let updatedItem: any;

    // Execute state update AND outbox event insertion in a single atomic database transaction
    await db.transaction(async (tx) => {
      const updated = await orderRepository.updateOrderItemStatus(itemId, status as OrderItemStatus, tx);
      updatedItem = updated[0];

      // Dynamic aggregation: Check if all items in this order are updated to update parent order status
      const allItems = await orderRepository.findOrderItemsByOrderId(item.orderId, tx);
      const statuses = allItems.map((i) => i.status);

      let orderStatus = OrderStatus.PROCESSING;
      if (statuses.every((s) => s === OrderItemStatus.DELIVERED)) {
        orderStatus = OrderStatus.DELIVERED;
      } else if (statuses.every((s) => s === OrderItemStatus.CANCELLED)) {
        orderStatus = OrderStatus.CANCELLED;
      } else if (statuses.some((s) => s === OrderItemStatus.SHIPPED || s === OrderItemStatus.DELIVERED)) {
        orderStatus = OrderStatus.SHIPPING;
      }

      await orderRepository.updateOrderStatus(item.orderId, orderStatus, tx);

      // Outbox event insertion inside same SQL transaction
      if (status === OrderItemStatus.DELIVERED) {
        await orderRepository.createOutboxEvent(
          {
            aggregateType: "ORDER_ITEM",
            aggregateId: item.id,
            eventType: ORDER_ROUTING_KEYS.ORDER_ITEM_DELIVERED,
            payload: {
              orderItemId: item.id,
              orderId: item.orderId,
              sellerId,
              timestamp: new Date().toISOString(),
            },
          },
          tx
        );
        console.log(`[ORDER SERVICE] Outbox event queued: ORDER_ITEM_DELIVERED for item ${item.id}`);
      } else if (status === OrderItemStatus.CANCELLED) {
        await orderRepository.createOutboxEvent(
          {
            aggregateType: "ORDER_ITEM",
            aggregateId: item.id,
            eventType: ORDER_ROUTING_KEYS.ORDER_ITEM_CANCELLED,
            payload: {
              orderItemId: item.id,
              orderId: item.orderId,
              productId: item.productId,
              quantity: item.quantity,
              sellerId,
              timestamp: new Date().toISOString(),
            },
          },
          tx
        );
        console.log(`[ORDER SERVICE] Outbox event queued: ORDER_ITEM_CANCELLED for item ${item.id}`);
      }
    });

    return updatedItem;
  },

  /**
   * Confirms an order after PAYMENT_COMPLETED event is received from Payment Service.
   * Updates DB status to PROCESSING and queues ORDER_CONFIRMED outbox event.
   */
  async confirmOrder(orderId: string) {
    console.log(`[ORDER SERVICE] Confirming order ${orderId}...`);

    const order = await orderRepository.findOrderById(orderId);
    if (!order) {
      console.error(`[ORDER SERVICE] Cannot confirm: Order ${orderId} not found.`);
      await this.triggerSagaPaymentCompensation(orderId, "Order record not found in DB");
      return;
    }

    try {
      await db.transaction(async (tx) => {
        await orderRepository.updateOrderStatus(orderId, OrderStatus.PROCESSING, tx);
        await orderRepository.updateAllOrderItemsStatusByOrderId(orderId, OrderItemStatus.PROCESSING, tx);

        const items = await orderRepository.findOrderItemsByOrderId(orderId, tx);

        await orderRepository.createOutboxEvent(
          {
            aggregateType: "ORDER",
            aggregateId: order.id,
            eventType: ORDER_ROUTING_KEYS.ORDER_CONFIRMED,
            payload: {
              orderId: order.id,
              userId: order.userId,
              items: items.map((item) => ({
                orderItemId: item.id,
                productId: item.productId,
                quantity: item.quantity,
                price: item.price,
                sellerId: item.sellerId,
              })),
              timestamp: new Date().toISOString(),
            },
          },
          tx
        );
        console.log(`[ORDER SERVICE] Outbox event queued: ORDER_CONFIRMED for order ${orderId}`);
      });
    } catch (err: any) {
      console.error(`[ORDER SERVICE] Failed to confirm order ${orderId}:`, err);
      await this.triggerSagaPaymentCompensation(orderId, err.message || "Failed to update order status to CONFIRMED");
    }
  },

  /**
   * Cancels an order when stock allocation or inventory fails.
   * Updates DB status to CANCELLED and queues ORDER_CANCELLED outbox event.
   */
  async cancelOrder(orderId: string, reason?: string) {
    console.log(`[ORDER SERVICE] Cancelling order ${orderId} (Reason: ${reason || "N/A"})...`);

    const order = await orderRepository.findOrderById(orderId);
    if (!order) {
      console.warn(`[ORDER SERVICE] Order ${orderId} not found for cancellation.`);
      return;
    }

    await db.transaction(async (tx) => {
      await orderRepository.updateOrderStatus(orderId, OrderStatus.CANCELLED, tx);
      await orderRepository.updateAllOrderItemsStatusByOrderId(orderId, OrderItemStatus.CANCELLED, tx);

      await orderRepository.createOutboxEvent(
        {
          aggregateType: "ORDER",
          aggregateId: orderId,
          eventType: ORDER_ROUTING_KEYS.ORDER_CANCELLED,
          payload: {
            orderId,
            userId: order.userId,
            reason: reason || "Order processing failed or stock allocation unavailable",
            timestamp: new Date().toISOString(),
          },
        },
        tx
      );
      console.log(`[ORDER SERVICE] Outbox event queued: ORDER_CANCELLED for order ${orderId}`);
    });
  },

  /**
   * Queues SAGA_COMPENSATE_PAYMENT outbox event to trigger full payment refund when order processing fails.
   */
  async triggerSagaPaymentCompensation(orderId: string, reason: string) {
    try {
      await db.transaction(async (tx) => {
        await orderRepository.createOutboxEvent(
          {
            aggregateType: "ORDER",
            aggregateId: orderId,
            eventType: ORDER_ROUTING_KEYS.SAGA_COMPENSATE_PAYMENT,
            payload: {
              orderId,
              reason,
              timestamp: new Date().toISOString(),
            },
          },
          tx
        );
      });
      console.log(`[ORDER SERVICE] Outbox event queued: SAGA_COMPENSATE_PAYMENT for order ${orderId}`);
    } catch (err) {
      console.error("[ORDER SERVICE] Failed to queue SAGA_COMPENSATE_PAYMENT outbox event:", err);
    }
  },
};

export default orderService;
