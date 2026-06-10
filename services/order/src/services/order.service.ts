import orderRepository from "@repositories/order.repository.js";
import { HttpError } from "@utils/http-error.js";
import { OrderStatus, OrderItemStatus } from "@/types/status.js";

export interface CheckoutInputItem {
  productId: string;
  quantity: number;
  price: number;
  sellerId: string;
}

const orderService = {
  async checkout(userId: string, items: CheckoutInputItem[]) {
    if (items.length === 0) {
      throw new HttpError("Cannot checkout an empty order", 400);
    }

    // 1. Calculate total price
    let totalPrice = 0;
    for (const item of items) {
      totalPrice += item.price * item.quantity;
    }

    // 2. Create Order record in PENDING state
    const order = await orderRepository.createOrder({
      userId,
      totalPrice: totalPrice.toFixed(2),
      status: OrderStatus.PENDING,
    });

    // 3. Create Order Items records
    const orderItemInputs = items.map((item) => ({
      orderId: order.id,
      productId: item.productId,
      quantity: item.quantity,
      price: item.price.toFixed(2),
      sellerId: item.sellerId,
      status: OrderItemStatus.PENDING,
    }));

    const savedItems = await orderRepository.createOrderItems(orderItemInputs);

    return {
      ...order,
      items: savedItems,
    };
  },

  async getUserOrders(userId: string) {
    return orderRepository.findOrdersByUserId(userId);
  },

  async getOrderById(orderId: number, userId: string) {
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

  async updateShipmentStatus(itemId: number, sellerId: string, status: string) {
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
