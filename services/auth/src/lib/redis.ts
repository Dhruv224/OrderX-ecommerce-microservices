import { Redis } from "ioredis";
import env from "@config/env.js";

export const redis = new Redis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,

  // 1. Connection Identifier (Priceless for debugging in Redis CLIENT LIST)
  connectionName: `${env.SERVICE_NAME || "auth"}-${process.pid}`,

  // 2. Network & Timeout SLA Controls
  connectTimeout: 5000,          // 5s TCP connection timeout (fails fast if container unreachable)
  commandTimeout: 1000,          // 1s per-command deadline (prevents hanging HTTP requests)
  keepAlive: 30000,              // Sends TCP keep-alive probes every 30s (prevents idle drops by firewalls)

  // 3. High Availability & Reconnection Resilience
  enableReadyCheck: true,        // Sends INFO check to ensure Redis finished loading RDB/AOF before sending commands
  maxRetriesPerRequest: 3,       // Fails command after 3 attempts during outage instead of queuing infinitely
  
  // Exponential backoff strategy with a 3-second max cap to prevent reconnect stampedes
  retryStrategy(times: number) {
    const delay = Math.min(times * 100, 3000);
    console.warn(`[REDIS RECONNECT] (${env.SERVICE_NAME}) Attempt #${times}. Reconnecting in ${delay}ms...`);
    return delay;
  },

  // Sentinel & Master-Replica Failover Handler
  reconnectOnError(err: Error) {
    const targetErrors = ["READONLY", "ETIMEDOUT", "CLUSTERDOWN"];
    const shouldReconnect = targetErrors.some((t) => err.message.includes(t));
    return shouldReconnect ? 2 : false; // 2 = Reconnect & resend failed command to new master
  },

  // 4. Performance & Memory Safeguards
  enableAutoPipelining: true,    // Batches concurrent async commands in same event-loop tick into 1 TCP packet
  enableOfflineQueue: env.NODE_ENV !== "production", // Disables offline queue in PROD to prevent RAM explosion

  // 5. Keyspace Isolation
  keyPrefix: `orderx:${env.SERVICE_NAME}:`, // Transparently prepends keyPrefix to all keys
});

redis.on("connect", () => {
  console.log(`[REDIS] (${env.SERVICE_NAME}) Successfully connected to Redis instance.`);
});

redis.on("error", (err: Error) => {
  console.error(`[REDIS CLIENT ERROR] (${env.SERVICE_NAME}):`, err.message);
});
