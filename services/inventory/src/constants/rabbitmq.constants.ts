export const ECOM_EXCHANGE = "ecom.events";

export const INVENTORY_QUEUES = {
  INVENTORY_EVENTS: "inventory.inventory-events.queue",
  INVENTORY_EVENTS_DLQ: "inventory.inventory-events.dlq",
} as const;

export const INVENTORY_ROUTING_KEYS = {
  // Published by Inventory Service
  INVENTORY_FAILED: "inventory.failed",

  // Dead Letter Queue
  DLQ: "inventory.dlq",

  // Consumed by Inventory Service
  ORDER_CONFIRMED: "order.confirmed",
  ORDER_ITEM_CANCELLED: "order.item.cancelled",
} as const;
