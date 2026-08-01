import { ConsumeMessage } from "amqplib";
import { rabbitmq } from "../lib/rabbitMq.js";
import { INVENTORY_QUEUES, INVENTORY_ROUTING_KEYS } from "../constants/index.js";
import productService from "../services/product.service.js";

export async function registerInventorySubscribers(): Promise<void> {
  console.log("[INVENTORY SUBSCRIBER] Registering queue subscribers...");

  await rabbitmq.subscribe(
    INVENTORY_QUEUES.INVENTORY_EVENTS,
    async (content: any, rawMessage: ConsumeMessage) => {
      const routingKey = (rawMessage.properties.headers?.["x-original-routing-key"] as string) || rawMessage.fields.routingKey;
      console.log(`[INVENTORY SUBSCRIBER] Event received with key "${routingKey}":`, content);

      switch (routingKey) {
        case INVENTORY_ROUTING_KEYS.ORDER_CONFIRMED: {
          const { orderId, items } = content;
          if (orderId && Array.isArray(items)) {
            console.log(`[INVENTORY SUBSCRIBER] Allocating stock for orderId: ${orderId}`);
            await productService.allocateStockForOrder(orderId, items);
          } else {
            console.warn("[INVENTORY SUBSCRIBER] ORDER_CONFIRMED payload missing orderId or items array");
          }
          break;
        }

        case INVENTORY_ROUTING_KEYS.ORDER_ITEM_CANCELLED: {
          const { productId, quantity } = content;
          if (productId && typeof quantity === "number") {
            console.log(`[INVENTORY SUBSCRIBER] Releasing product stock for productId: ${productId}, quantity: ${quantity}`);
            await productService.releaseProductStock(productId, quantity);
          } else {
            console.warn("[INVENTORY SUBSCRIBER] ORDER_ITEM_CANCELLED payload missing productId or quantity");
          }
          break;
        }

        default:
          console.warn(`[INVENTORY SUBSCRIBER] Unhandled event routing key: "${routingKey}"`);
      }
    }
  );

  console.log("[INVENTORY SUBSCRIBER] Queue subscribers registered successfully.");
}
