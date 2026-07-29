import { TopologyConfig } from "../lib/rabbitMq.js";
import { ECOM_EXCHANGE, ORDER_QUEUES, ORDER_ROUTING_KEYS } from "../constants/index.js";

export const orderTopology: TopologyConfig = {
  exchanges: [
    {
      name: ECOM_EXCHANGE,
      type: "topic",
      options: { durable: true },
    },
  ],
  queues: [
    {
      name: ORDER_QUEUES.ORDER_EVENTS,
      prefetch: 10,
      bindings: [
        {
          exchange: ECOM_EXCHANGE,
          routingKey: ORDER_ROUTING_KEYS.PAYMENT_COMPLETED,
        },
        {
          exchange: ECOM_EXCHANGE,
          routingKey: ORDER_ROUTING_KEYS.INVENTORY_FAILED,
        },
      ],
      deadLetter: {
        exchange: ECOM_EXCHANGE,
        routingKey: ORDER_ROUTING_KEYS.DLQ,
        queueName: ORDER_QUEUES.ORDER_EVENTS_DLQ,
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
