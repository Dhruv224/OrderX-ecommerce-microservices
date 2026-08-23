export const CACHE_TTL = {
  PRODUCT_DETAIL: 900,   // 15 minutes (900 seconds)
  PRODUCT_LIST: 600,     // 10 minutes (600 seconds)
  SELLER_PROFILE: 86400, // 24 hours (86,400 seconds) - Low churn data
  NULL_SENTINEL: 60,     // 1 minute (60 seconds) protection against scraper/penetration attacks
  LOCK_TTL: 5,           // 5 seconds lock timeout for mutex/stampede protection
} as const;

/**
 * Centralized Cache Key Builder Functions
 */
export const CACHE_KEYS = {
  // Product Catalog Keys (Relative paths - keyPrefix handles "orderx:inventory:")
  PRODUCT_DETAIL: (productId: string) => `product:${productId}`,
  PRODUCT_LIST: (page: number, limit: number) => `products:page:${page}:limit:${limit}`,
  PRODUCT_CATALOG_PATTERN: () => `products:*`,

  // Seller & Auth Keys
  SELLER_PROFILE: (sellerId: string) => `seller:${sellerId}`,

  // Concurrency & Security Keys
  LOCK_PRODUCT: (productId: string) => `lock:product:${productId}`,
} as const;
