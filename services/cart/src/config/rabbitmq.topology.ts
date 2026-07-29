import { TopologyConfig } from "../lib/rabbitMq.js";
import { ECOM_EXCHANGE, CART_QUEUES, CART_ROUTING_KEYS } from "../constants/index.js";

export const cartTopology: TopologyConfig = {
  exchanges: [
    {
      name: ECOM_EXCHANGE,
      type: "topic",
      options: { durable: true },
    },
  ],
  queues: [
    {
      name: CART_QUEUES.CART_EVENTS,
      prefetch: 10,
      bindings: [
        {
          exchange: ECOM_EXCHANGE,
          routingKey: CART_ROUTING_KEYS.ORDER_CONFIRMED,
        },
      ],
      deadLetter: {
        exchange: ECOM_EXCHANGE,
        routingKey: CART_ROUTING_KEYS.DLQ,
        queueName: CART_QUEUES.CART_EVENTS_DLQ,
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
