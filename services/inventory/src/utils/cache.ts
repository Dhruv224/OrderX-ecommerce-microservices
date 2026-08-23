import { redis } from "../lib/redis.js";
import { CACHE_TTL } from "../constants/cache.constants.js";

/**
 * Options to configure individual cache safeguards per route.
 */
export interface UnifiedCacheOptions {
  enableLock?: boolean;          // Guard against Cache Stampede using Mutex Lock (Default: true)
  lockTtlMs?: number;            // Mutex Lock expiration in ms (Default: 5000ms)
  enableNullCache?: boolean;     // Guard against Cache Penetration by caching nulls (Default: true)
  nullTtlSeconds?: number;       // Sentinel Null TTL in seconds (Default: 60s)
  enableJitter?: boolean;        // Guard against Cache Avalanche using TTL Jitter (Default: true)
  maxJitterSeconds?: number;     // Maximum Jitter delta in seconds (Default: 120s)
}

const NULL_SENTINEL = "__NULL_RECORD__";

/**
 * PRODUCTION-GRADE UNIFIED CACHE WRAPPER
 * Combines Cache-Aside, Mutex Locking, Sentinel Null Caching, TTL Jitter, and Graceful Fallback into ONE function.
 */
export async function getOrSetCache<T>(
  key: string,
  baseTtlSeconds: number,
  dbFallback: () => Promise<T | null>,
  options: UnifiedCacheOptions = {}
): Promise<T | null> {
  // Set default option values
  const enableLock = options.enableLock ?? true;
  const lockTtlMs = options.lockTtlMs ?? CACHE_TTL.LOCK_TTL * 1000;
  const enableNullCache = options.enableNullCache ?? true;
  const nullTtlSeconds = options.nullTtlSeconds ?? CACHE_TTL.NULL_SENTINEL;
  const enableJitter = options.enableJitter ?? true;
  const maxJitterSeconds = options.maxJitterSeconds ?? 120;

  // STEP 1: Attempt Redis Read
  try {
    const cached = await redis.get(key);

    // Guard 1: Cache Penetration Check
    if (enableNullCache && cached === NULL_SENTINEL) {
      console.log(`[PENETRATION GUARD] Direct 404 from Redis for non-existent key: "${key}"`);
      return null;
    }

    // Cache Hit: Parse and return stored JSON object
    if (cached) {
      console.log(`[CACHE HIT] Key: "${key}"`);
      return JSON.parse(cached) as T;
    }
  } catch (err) {
    console.error(`[CACHE READ ERROR] Key "${key}". Falling back to DB:`, err);
  }

  // STEP 2: Cache Miss -> Handle Stampede Protection using Mutex Lock
  console.log(`[CACHE MISS] Key: "${key}". Resolving from Database...`);

  if (enableLock) {
    const lockKey = `lock:${key}`;

    try {
      // Try acquiring atomic lock (NX = Only if absent, PX = Expire in ms)
      const lockAcquired = await redis.set(lockKey, "1", "PX", lockTtlMs, "NX");

      if (lockAcquired !== "OK") {
        // Current request lost lock -> Sleep 50ms and retry from Redis
        console.log(`[STAMPEDE GUARD] Lock contention for key "${key}". Sleeping 50ms...`);
        await new Promise((resolve) => setTimeout(resolve, 50));
        return getOrSetCache(key, baseTtlSeconds, dbFallback, options);
      }
    } catch (err) {
      console.error(`[LOCK ERROR] Failed acquiring lock for "${key}":`, err);
    }
  }

  // STEP 3: Execute Database Query (Single Lock Winner)
  try {
    const freshData = await dbFallback();

    // Guard 2: Cache Penetration Sentinel Handling
    if (freshData === null || freshData === undefined) {
      if (enableNullCache) {
        console.log(`[PENETRATION GUARD] Storing sentinel null for key "${key}" (${nullTtlSeconds}s)`);
        await redis.setex(key, nullTtlSeconds, NULL_SENTINEL);
      }
      return null;
    }

    // Guard 3: Cache Avalanche Jitter Calculation
    let finalTtl = baseTtlSeconds;
    if (enableJitter) {
      const randomJitter = Math.floor(Math.random() * maxJitterSeconds);
      finalTtl = baseTtlSeconds + randomJitter;
    }

    // STEP 4: Store Fresh Data in Redis
    await redis.setex(key, finalTtl, JSON.stringify(freshData));
    console.log(`[CACHE STORED] Key: "${key}" (TTL: ${finalTtl}s incl. Jitter)`);

    return freshData;
  } finally {
    // STEP 5: Always release Mutex Lock safely
    if (enableLock) {
      try {
        await redis.del(`lock:${key}`);
      } catch (err) {
        console.error(`[LOCK RELEASE ERROR] Key "${key}":`, err);
      }
    }
  }
}

/**
 * Cache Breakdown Protection (Hotspot Key Expiration)
 * Uses Soft TTL (Logical Expiration) + Non-Blocking Async Background Refresh.
 * Returns stale cached data instantly (<2ms) while asynchronously refreshing Redis in the background.
 */
interface CacheEnvelope<T> {
  data: T;
  logicalExpireAt: number;
}

export async function getCacheWithBackgroundRefresh<T>(
  key: string,
  baseTtlSeconds: number,
  dbFallback: () => Promise<T>
): Promise<T> {
  try {
    const raw = await redis.get(key);
    const now = Date.now();

    if (raw) {
      const envelope: CacheEnvelope<T> = JSON.parse(raw);

      if (now > envelope.logicalExpireAt) {
        console.log(`[BREAKDOWN GUARD] Soft TTL expired for hotspot key "${key}". Triggering async background refresh...`);
        dbFallback()
          .then(async (freshData) => {
            const newEnvelope: CacheEnvelope<T> = {
              data: freshData,
              logicalExpireAt: Date.now() + baseTtlSeconds * 1000,
            };
            await redis.setex(key, baseTtlSeconds * 2, JSON.stringify(newEnvelope));
            console.log(`[BREAKDOWN GUARD] Async background refresh completed for key "${key}"`);
          })
          .catch((err) => console.error(`[BACKGROUND REFRESH ERROR] Key "${key}":`, err));
      }

      return envelope.data;
    }
  } catch (err) {
    console.error(`[CACHE BREAKDOWN READ ERROR] Key "${key}". Falling back to DB:`, err);
  }

  const freshData = await dbFallback();
  try {
    const envelope: CacheEnvelope<T> = {
      data: freshData,
      logicalExpireAt: Date.now() + baseTtlSeconds * 1000,
    };
    await redis.setex(key, baseTtlSeconds * 2, JSON.stringify(envelope));
  } catch (err) {
    console.error(`[CACHE BREAKDOWN WRITE ERROR] Key "${key}":`, err);
  }

  return freshData;
}

/**
 * Purges keys matching a pattern (e.g. "products:*")
 */
export async function invalidateCachePattern(pattern: string): Promise<void> {
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      // Stripping prefix because redis.del() automatically re-applies keyPrefix
      const relativeKeys = keys.map((k: string) => k.replace(/^orderx:[^:]+:/, ""));
      await redis.del(...relativeKeys);
      console.log(`[CACHE INVALIDATED] Purged ${relativeKeys.length} keys matching pattern "${pattern}"`);
    }
  } catch (err) {
    console.error(`[CACHE INVALIDATION ERROR] Pattern "${pattern}":`, err);
  }
}
