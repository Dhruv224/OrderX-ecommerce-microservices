export const ECOM_EXCHANGE = "ecom.events";

export const ORDER_QUEUES = {
  ORDER_EVENTS: "order.order-events.queue",
  ORDER_EVENTS_DLQ: "order.order-events.dlq",
} as const;

export const ORDER_ROUTING_KEYS = {
  // Published by Order Service
  ORDER_CONFIRMED: "order.confirmed",
  ORDER_CANCELLED: "order.cancelled",
  ORDER_ITEM_CANCELLED: "order.item.cancelled",

  // Dead Letter Queue
  DLQ: "order.dlq",

  // Consumed by Order Service
  PAYMENT_COMPLETED: "payment.completed",
  INVENTORY_FAILED: "inventory.failed",
  SAGA_COMPENSATE_PAYMENT: "saga.payment.compensate",
} as const;
