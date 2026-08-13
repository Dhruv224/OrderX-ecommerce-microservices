import orderRepository from "../repositories/order.repository.js";
import { rabbitmq } from "../lib/rabbitMq.js";
import { ECOM_EXCHANGE } from "../constants/index.js";

let workerTimer: NodeJS.Timeout | null = null;
let isProcessing = false;

export async function processOutboxQueue(): Promise<void> {
  console.log("Order: Processing outbox queue...", new Date().toLocaleTimeString())
  if (isProcessing) return;
  isProcessing = true;

  try {
    const pendingEvents = await orderRepository.findPendingOutboxEvents(50);
    if (pendingEvents.length === 0) {
      isProcessing = false;
      return;
    }

    console.log(`[OUTBOX WORKER] Processing ${pendingEvents.length} pending outbox events...`);

    for (const event of pendingEvents) {
      try {
        await rabbitmq.publish(
          ECOM_EXCHANGE,
          event.eventType,
          event.payload
        );

        await orderRepository.updateOutboxEventStatus(event.id, "PUBLISHED");
        console.log(`[OUTBOX WORKER] Successfully published outbox event ${event.id} ("${event.eventType}")`);
      } catch (publishErr) {
        const nextRetry = (event.retryCount || 0) + 1;
        const maxRetries = 5;

        console.error(
          `[OUTBOX WORKER] Failed to publish outbox event ${event.id} (attempt ${nextRetry}/${maxRetries}):`,
          publishErr
        );

        if (nextRetry >= maxRetries) {
          await orderRepository.updateOutboxEventStatus(event.id, "FAILED", nextRetry);
        } else {
          await orderRepository.updateOutboxEventStatus(event.id, "PENDING", nextRetry);
        }
      }
    }
  } catch (err) {
    console.error("[OUTBOX WORKER] Error during outbox processing cycle:", err);
  } finally {
    isProcessing = false;
  }
}

export function startOutboxWorker(intervalMs = 30000): void {
  if (workerTimer) {
    console.warn("[OUTBOX WORKER] Worker already running.");
    return;
  }

  console.log(`[OUTBOX WORKER] Starting outbox polling worker (interval: ${intervalMs}ms)...`);
  workerTimer = setInterval(() => {
    void processOutboxQueue();
  }, intervalMs);
}

export function stopOutboxWorker(): void {
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = null;
    console.log("[OUTBOX WORKER] Outbox worker stopped.");
  }
}
