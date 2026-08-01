import { TopologyConfig } from "../lib/rabbitMq.js";
import { ECOM_EXCHANGE, PAYMENT_QUEUES, PAYMENT_ROUTING_KEYS } from "../constants/index.js";

export const paymentTopology: TopologyConfig = {
  exchanges: [
    {
      name: ECOM_EXCHANGE,
      type: "topic",
      options: { durable: true },
    },
  ],
  queues: [
    {
      name: PAYMENT_QUEUES.ORDER_EVENTS,
      prefetch: 10,
      bindings: [
        {
          exchange: ECOM_EXCHANGE,
          routingKey: PAYMENT_ROUTING_KEYS.ORDER_CANCELLED,
        },
        {
          exchange: ECOM_EXCHANGE,
          routingKey: PAYMENT_ROUTING_KEYS.ORDER_ITEM_CANCELLED,
        },
        {
          exchange: ECOM_EXCHANGE,
          routingKey: PAYMENT_ROUTING_KEYS.ORDER_ITEM_DELIVERED,
        },
        {
          exchange: ECOM_EXCHANGE,
          routingKey: PAYMENT_ROUTING_KEYS.INVENTORY_FAILED,
        },
        {
          exchange: ECOM_EXCHANGE,
          routingKey: PAYMENT_ROUTING_KEYS.SAGA_COMPENSATE_PAYMENT,
        },
      ],
      deadLetter: {
        exchange: ECOM_EXCHANGE,
        routingKey: PAYMENT_ROUTING_KEYS.DLQ,
        queueName: PAYMENT_QUEUES.ORDER_EVENTS_DLQ,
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
