import { ConsumeMessage } from "amqplib";
import { rabbitmq } from "../lib/rabbitMq.js";
import { CART_QUEUES, CART_ROUTING_KEYS } from "../constants/index.js";
import cartService from "../services/cart.service.js";

export async function registerCartSubscribers(): Promise<void> {
  console.log("[CART SUBSCRIBER] Registering queue subscribers...");

  await rabbitmq.subscribe(
    CART_QUEUES.CART_EVENTS,
    async (content: any, rawMessage: ConsumeMessage) => {
      const routingKey = (rawMessage.properties.headers?.["x-original-routing-key"] as string) || rawMessage.fields.routingKey;
      console.log(`[CART SUBSCRIBER] Event received with key "${routingKey}":`, content);

      switch (routingKey) {
        case CART_ROUTING_KEYS.ORDER_CONFIRMED: {
          const { userId } = content;
          if (userId) {
            console.log(`[CART SUBSCRIBER] Clearing cart for userId: ${userId}`);
            await cartService.clearCart(userId);
          } else {
            console.warn("[CART SUBSCRIBER] ORDER_CONFIRMED payload missing userId");
          }
          break;
        }

        default:
          console.warn(`[CART SUBSCRIBER] Unhandled event routing key: "${routingKey}"`);
      }
    }
  );

  console.log("[CART SUBSCRIBER] Queue subscribers registered successfully.");
}
