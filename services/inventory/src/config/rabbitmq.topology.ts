import { TopologyConfig } from "../lib/rabbitMq.js";
import { ECOM_EXCHANGE, INVENTORY_QUEUES, INVENTORY_ROUTING_KEYS } from "../constants/index.js";

export const inventoryTopology: TopologyConfig = {
  exchanges: [
    {
      name: ECOM_EXCHANGE,
      type: "topic",
      options: { durable: true },
    },
  ],
  queues: [
    {
      name: INVENTORY_QUEUES.INVENTORY_EVENTS,
      prefetch: 10,
      bindings: [
        {
          exchange: ECOM_EXCHANGE,
          routingKey: INVENTORY_ROUTING_KEYS.ORDER_CONFIRMED,
        },
        {
          exchange: ECOM_EXCHANGE,
          routingKey: INVENTORY_ROUTING_KEYS.ORDER_ITEM_CANCELLED,
        },
      ],
      deadLetter: {
        exchange: ECOM_EXCHANGE,
        routingKey: INVENTORY_ROUTING_KEYS.DLQ,
        queueName: INVENTORY_QUEUES.INVENTORY_EVENTS_DLQ,
      },
      retry: {
        maxRetries: 3,
        initialDelayMs: 1000,
        backoffMultiplier: 2,
        maxDelayMs: 60000,
      },
    },
  ],
};
