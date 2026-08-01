import { ConsumeMessage } from "amqplib";
import { rabbitmq } from "../lib/rabbitMq.js";
import { PAYMENT_QUEUES, PAYMENT_ROUTING_KEYS } from "../constants/index.js";
import paymentService from "../services/payment.service.js";

export async function registerPaymentSubscribers(): Promise<void> {
  console.log("[PAYMENT SUBSCRIBER] Registering queue subscribers...");

  await rabbitmq.subscribe(
    PAYMENT_QUEUES.ORDER_EVENTS,
    async (content: any, rawMessage: ConsumeMessage) => {
      const routingKey = (rawMessage.properties.headers?.["x-original-routing-key"] as string) || rawMessage.fields.routingKey;
      console.log(`[PAYMENT SUBSCRIBER] Event received with key "${routingKey}":`, content);

      switch (routingKey) {
        case PAYMENT_ROUTING_KEYS.INVENTORY_FAILED:
        case PAYMENT_ROUTING_KEYS.ORDER_CANCELLED: {
          const { orderId } = content;
          if (orderId) {
            console.log(`[PAYMENT SAGA COMPENSATE] Executing full order refund for orderId: ${orderId}`);
            await paymentService.refundFullOrder(orderId);
          } else {
            console.warn("[PAYMENT SAGA COMPENSATE] Event payload missing orderId");
          }
          break;
        }

        case PAYMENT_ROUTING_KEYS.ORDER_ITEM_CANCELLED: {
          const { orderItemId } = content;
          if (orderItemId) {
            console.log(`[PAYMENT SAGA COMPENSATE] Executing item refund for orderItemId: ${orderItemId}`);
            await paymentService.refundItem(orderItemId);
          } else {
            console.warn("[PAYMENT SAGA COMPENSATE] Event payload missing orderItemId");
          }
          break;
        }

        case PAYMENT_ROUTING_KEYS.ORDER_ITEM_DELIVERED: {
          const { orderItemId } = content;
          if (orderItemId) {
            console.log(`[PAYMENT SUBSCRIBER] Item delivered. Releasing seller escrow for orderItemId: ${orderItemId}`);
            await paymentService.releaseSellerEscrow(orderItemId);
          } else {
            console.warn("[PAYMENT SUBSCRIBER] ORDER_ITEM_DELIVERED payload missing orderItemId");
          }
          break;
        }

        case PAYMENT_ROUTING_KEYS.SAGA_COMPENSATE_PAYMENT: {
          const { orderItemId, orderId } = content;
          if (orderItemId) {
            console.log(`[PAYMENT SAGA COMPENSATE] Executing item refund compensation for orderItemId: ${orderItemId}`);
            await paymentService.refundItem(orderItemId);
          } else if (orderId) {
            console.log(`[PAYMENT SAGA COMPENSATE] Executing full order refund compensation for orderId: ${orderId}`);
            await paymentService.refundFullOrder(orderId);
          } else {
            console.warn("[PAYMENT SAGA COMPENSATE] Event payload missing both orderItemId and orderId");
          }
          break;
        }

        default:
          console.warn(`[PAYMENT SUBSCRIBER] Unhandled event routing key: "${routingKey}"`);
      }
    }
  );

  console.log("[PAYMENT SUBSCRIBER] Queue subscribers registered successfully.");
}
