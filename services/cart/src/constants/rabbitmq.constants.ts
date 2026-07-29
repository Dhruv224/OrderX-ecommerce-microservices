export const ECOM_EXCHANGE = "ecom.events";

export const CART_QUEUES = {
  CART_EVENTS: "cart.cart-events.queue",
  CART_EVENTS_DLQ: "cart.cart-events.dlq",
} as const;

export const CART_ROUTING_KEYS = {
  // Dead Letter Queue
  DLQ: "cart.dlq",

  // Consumed by Cart Service
  ORDER_CONFIRMED: "order.confirmed",
} as const;
