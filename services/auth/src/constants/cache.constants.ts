export const CACHE_TTL = {
  SELLER_PROFILE: 86400, // 24 hours (86,400 seconds) - Low churn data
} as const;

/**
 * Centralized Cache Key Builder Functions
 */
export const CACHE_KEYS = {
  SELLER_PROFILE: (sellerId: string) => `seller:${sellerId}`,
} as const;
