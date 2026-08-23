import { redis } from "../lib/redis.js";
import { CACHE_KEYS, CACHE_TTL } from "../constants/index.js";
import axios from "axios";
import env from "@config/env.js";

export type SellerInfo = { id: string; email: string; createdAt: string; stripeAccountId?: string };

const authApi = axios.create({
  baseURL: `${env.AUTH_SERVICE_URL}/api/auth/internal`,
  headers: { "x-internal-api-key": env.INTERNAL_API_KEY },
});

export const authClient = {
  /**
   * Batch fetches seller accounts using Redis MGET caching + HTTP fallback for uncached IDs.
   */
  async getSellersByIds(ids: string[]): Promise<Record<string, SellerInfo>> {
    if (ids.length === 0) return {};

    const uniqueIds = [...new Set(ids)];
    const relativeKeys = uniqueIds.map((id) => CACHE_KEYS.SELLER_PROFILE(id));
    const result: Record<string, SellerInfo> = {};
    const uncachedIds: string[] = [];

    // Step 1: Batch lookup via Redis MGET (Single network round-trip)
    try {
      const cachedValues = await redis.mget(...relativeKeys);
      uniqueIds.forEach((id, index) => {
        const val = cachedValues[index];
        if (val) {
          result[id] = JSON.parse(val) as SellerInfo;
        } else {
          uncachedIds.push(id);
        }
      });
      console.log(`[SELLER CACHE] Hits: ${Object.keys(result).length}, Misses: ${uncachedIds.length}`);
    } catch (err) {
      console.error("[SELLER CACHE READ ERROR] Falling back to HTTP batch query:", err);
      uncachedIds.push(...uniqueIds);
    }

    // Step 2: Fetch missing uncached seller IDs over HTTP from Auth microservice
    if (uncachedIds.length > 0) {
      console.log(`[SELLER HTTP FETCH] Fetching ${uncachedIds.length} missing seller(s) over HTTP...`);
      const { data } = await authApi.post("/users/batch", { ids: uncachedIds });
      const fetchedSellers = data.data as Record<string, SellerInfo>;

      // Step 3: Cache newly fetched sellers in Redis with 24-Hour TTL
      try {
        const pipeline = redis.pipeline();
        for (const [sellerId, sellerInfo] of Object.entries(fetchedSellers)) {
          result[sellerId] = sellerInfo;
          pipeline.setex(CACHE_KEYS.SELLER_PROFILE(sellerId), CACHE_TTL.SELLER_PROFILE, JSON.stringify(sellerInfo));
        }
        await pipeline.exec();
      } catch (err) {
        console.error("[SELLER CACHE WRITE ERROR] Failed setting seller cache in Redis:", err);
      }
    }

    return result;
  },
};
