import orderRepository from "@repositories/order.repository.js";
import { HttpError } from "@utils/http-error.js";
import { OrderStatus, OrderItemStatus } from "@/types/status.js";
import { getCart } from "./cart.service.js";
import { getProducts } from "./inventory.service.js";
import { struct } from "pb-util";
import { createCheckoutSessionUrl } from "./payment.service.js";
import { authClient } from "./auth.service.js";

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
    if (status !== OrderItemStatus.SHIPPED && status !== OrderItemStatus.DELIVERED) {
      throw new HttpError("Invalid status. Must be SHIPPED or DELIVERED", 400);
    }

    const item = await orderRepository.findOrderItemById(itemId);
    if (!item) {
      throw new HttpError("Order item not found", 404);
    }

    // Auth check: item must belong to the seller
    if (item.sellerId !== sellerId) {
      throw new HttpError("Forbidden: You are not the seller of this item", 403);
    }

    const updated = await orderRepository.updateOrderItemStatus(itemId, status as OrderItemStatus);

    // Dynamic aggregation: Check if all items in this order are updated to update parent order status
    const allItems = await orderRepository.findOrderItemsByOrderId(item.orderId);

    const statuses = allItems.map((i) => i.status);

    let orderStatus = OrderStatus.PROCESSING;
    if (statuses.every((s) => s === OrderItemStatus.DELIVERED)) {
      orderStatus = OrderStatus.DELIVERED;
    } else if (statuses.every((s) => s === OrderItemStatus.CANCELLED)) {
      orderStatus = OrderStatus.CANCELLED;
    } else if (statuses.some((s) => s === OrderItemStatus.SHIPPED || s === OrderItemStatus.DELIVERED)) {
      orderStatus = OrderStatus.SHIPPING;
    }

    await orderRepository.updateOrderStatus(item.orderId, orderStatus);

    return updated[0];
  },
};

export default orderService;
