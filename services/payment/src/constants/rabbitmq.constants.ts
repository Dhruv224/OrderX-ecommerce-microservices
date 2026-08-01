export const ECOM_EXCHANGE = "ecom.events";

export const PAYMENT_QUEUES = {
  ORDER_EVENTS: "payment.order-events.queue",
  ORDER_EVENTS_DLQ: "payment.order-events.dlq",
} as const;

export const PAYMENT_ROUTING_KEYS = {
  // Published by Payment Service
  PAYMENT_COMPLETED: "payment.completed",
  PAYMENT_FAILED: "payment.failed",
  PAYMENT_REFUNDED: "payment.refunded",

  // Dead Letter Queue
  DLQ: "payment.dlq",

  // Consumed by Payment Service (Saga triggers & Compensating transactions)
  ORDER_CANCELLED: "order.cancelled",
  ORDER_ITEM_CANCELLED: "order.item.cancelled",
  ORDER_ITEM_DELIVERED: "order.item.delivered",
  INVENTORY_FAILED: "inventory.failed",
  SAGA_COMPENSATE_PAYMENT: "saga.payment.compensate",
} as const;
