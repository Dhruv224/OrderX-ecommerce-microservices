import { ConsumeMessage } from "amqplib";
import { rabbitmq } from "../lib/rabbitMq.js";
import { ORDER_QUEUES, ORDER_ROUTING_KEYS } from "../constants/index.js";
import orderService from "../services/order.service.js";

export async function registerOrderSubscribers(): Promise<void> {
  console.log("[ORDER SUBSCRIBER] Registering queue subscribers...");

  await rabbitmq.subscribe(
    ORDER_QUEUES.ORDER_EVENTS,
    async (content: any, rawMessage: ConsumeMessage) => {
      const routingKey = (rawMessage.properties.headers?.["x-original-routing-key"] as string) || rawMessage.fields.routingKey;
      console.log(`[ORDER SUBSCRIBER] Event received with key "${routingKey}":`, content);

      switch (routingKey) {
        case ORDER_ROUTING_KEYS.PAYMENT_COMPLETED: {
          const { orderId } = content;
          if (orderId) {
            console.log(`[ORDER SUBSCRIBER] Processing payment success for orderId: ${orderId}`);
            await orderService.confirmOrder(orderId);
          } else {
            console.warn("[ORDER SUBSCRIBER] PAYMENT_COMPLETED payload missing orderId");
          }
          break;
        }

        case ORDER_ROUTING_KEYS.INVENTORY_FAILED: {
          const { orderId, reason } = content;
          if (orderId) {
            console.log(`[ORDER SUBSCRIBER] Processing inventory failure for orderId: ${orderId}`);
            await orderService.cancelOrder(orderId, reason);
          } else {
            console.warn("[ORDER SUBSCRIBER] INVENTORY_FAILED payload missing orderId");
          }
          break;
        }

        default:
          console.warn(`[ORDER SUBSCRIBER] Unhandled event routing key: "${routingKey}"`);
      }
    }
  );

  console.log("[ORDER SUBSCRIBER] Queue subscribers registered successfully.");
}
