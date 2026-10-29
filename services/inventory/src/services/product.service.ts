import productRepository from "@repositories/product.repository.js";
import { authClient } from "@clients/auth.client.js";
import { HttpError } from "@utils/http-error.js";
import type { z } from "zod";
import type {
  createProductSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from "@validators/product.validator.js";
import { rabbitmq } from "../lib/rabbitMq.js";
import { redis } from "../lib/redis.js";
import { getOrSetCache, getCacheWithBackgroundRefresh, invalidateCachePattern } from "../utils/cache.js";
import { ECOM_EXCHANGE, INVENTORY_ROUTING_KEYS, CACHE_KEYS, CACHE_TTL } from "../constants/index.js";

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;

const productService = {
  async create(sellerId: string, input: CreateProductInput) {
    const created = await productRepository.create({ ...input, sellerId });
    await invalidateCachePattern(CACHE_KEYS.PRODUCT_CATALOG_PATTERN());
    return created;
  },

  async list(sellerId: string, query: ListProductsQuery) {
    const { page, limit } = query;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      productRepository.findPageBySeller(sellerId, skip, limit),
      productRepository.countBySeller(sellerId),
    ]);

    return { items, page, limit, total };
  },

  async getById(sellerId: string, productId: string) {
    const product = await productRepository.findByIdAndSeller(
      productId,
      sellerId
    );
    if (!product) {
      throw new HttpError("Product not found", 404);
    }
    return product;
  },

  async update(sellerId: string, productId: string, input: UpdateProductInput) {
    const product = await productRepository.updateByIdAndSeller(
      productId,
      sellerId,
      input
    );
    if (!product) {
      throw new HttpError("Product not found", 404);
    }

    try {
      await redis.del(CACHE_KEYS.PRODUCT_DETAIL(productId));
      await invalidateCachePattern(CACHE_KEYS.PRODUCT_CATALOG_PATTERN());
    } catch (err) {
      console.error(`[CACHE INVALIDATION ERROR] Product update (${productId}):`, err);
    }

    return product;
  },

  async remove(sellerId: string, productId: string) {
    const deleted = await productRepository.deleteByIdAndSeller(
      productId,
      sellerId
    );
    if (!deleted) {
      throw new HttpError("Product not found", 404);
    }

    try {
      await redis.del(CACHE_KEYS.PRODUCT_DETAIL(productId));
      await invalidateCachePattern(CACHE_KEYS.PRODUCT_CATALOG_PATTERN());
    } catch (err) {
      console.error(`[CACHE INVALIDATION ERROR] Product remove (${productId}):`, err);
    }

    return deleted;
  },

  async listPublic(query: ListProductsQuery) {
    const { page, limit } = query;
    const cacheKey = CACHE_KEYS.PRODUCT_LIST(page, limit);

    return getOrSetCache(cacheKey, CACHE_TTL.PRODUCT_LIST, async () => {
      const skip = (page - 1) * limit;

      const [items, total] = await Promise.all([
        productRepository.findPage(skip, limit),
        productRepository.countAll(),
      ]);

      const sellerIds = [...new Set(items.map((p) => p.sellerId))];
      const sellers = await authClient.getSellersByIds(sellerIds);

      const enriched = items.map((product) => ({
        ...product,
        seller: sellers[product.sellerId] ?? null,
      }));

      return { items: enriched, page, limit, total };
    });
  },

  async getPublicById(productId: string) {
    const cacheKey = CACHE_KEYS.PRODUCT_DETAIL(productId);

    const result = await getOrSetCache(cacheKey, CACHE_TTL.PRODUCT_DETAIL, async () => {
      const product = await productRepository.findById(productId);
      if (!product) {
        return null;
      }

      const sellers = await authClient.getSellersByIds([product.sellerId]);
      return { ...product, seller: sellers[product.sellerId] ?? null };
    });

    if (!result) {
      throw new HttpError("Product not found", 404);
    }

    return result;
  },

  /**
   * Hotspot Product Detail View using Soft TTL + Non-Blocking Async Background Refresh.
   * Protects against Cache Breakdown by instantly returning stale cached data (<2ms)
   * while asynchronously refreshing Redis in the background when Soft TTL expires.
   */
  async getHotspotById(productId: string) {
    const cacheKey = `hotspot:product:${productId}`;

    const result = await getCacheWithBackgroundRefresh(
      cacheKey,
      CACHE_TTL.PRODUCT_DETAIL,
      async () => {
        const product = await productRepository.findById(productId);
        if (!product) {
          return null;
        }

        const sellers = await authClient.getSellersByIds([product.sellerId]);
        return { ...product, seller: sellers[product.sellerId] ?? null };
      }
    );

    if (!result) {
      throw new HttpError("Product not found", 404);
    }

    return result;
  },

  async getByIds(productIds: string[]) {
    return productRepository.findByIds(productIds);
  },

  /**
   * Allocates stock for an order's line items atomically.
   * If any item fails allocation due to insufficient stock, rolls back previously deducted stock
   * and publishes the INVENTORY_FAILED event to trigger Saga compensation.
   */
  async allocateStockForOrder(
    orderId: string,
    items: Array<{ orderItemId: string; productId: string; quantity: number; sellerId: string }>
  ) {
    console.log(`[INVENTORY SERVICE] Allocating stock for order ${orderId} (${items.length} items)...`);

    const allocatedItems: Array<{ productId: string; quantity: number }> = [];

    for (const item of items) {
      const updated = await productRepository.deductStock(item.productId, item.quantity);

      if (!updated) {
        console.error(
          `[INVENTORY SERVICE] Stock allocation FAILED for productId ${item.productId} (requested: ${item.quantity}). Initiating rollback...`
        );

        for (const allocated of allocatedItems) {
          await productRepository.restoreStock(allocated.productId, allocated.quantity);
        }

        try {
          await rabbitmq.publish(
            ECOM_EXCHANGE,
            INVENTORY_ROUTING_KEYS.INVENTORY_FAILED,
            {
              orderId,
              reason: `Insufficient stock for product ${item.productId}`,
              failedProductId: item.productId,
              timestamp: new Date().toISOString(),
            }
          );
          console.log(`[INVENTORY SERVICE] Published INVENTORY_FAILED for order ${orderId}`);
        } catch (publishErr) {
          console.error("[INVENTORY SERVICE] Failed to publish INVENTORY_FAILED event:", publishErr);
        }

        return;
      }

      allocatedItems.push({ productId: item.productId, quantity: item.quantity });
    }

    // Invalidate cache for allocated products
    try {
      for (const item of allocatedItems) {
        await redis.del(CACHE_KEYS.PRODUCT_DETAIL(item.productId));
      }
      await invalidateCachePattern(CACHE_KEYS.PRODUCT_CATALOG_PATTERN());
    } catch (err) {
      console.error("[CACHE INVALIDATION ERROR] Stock allocation:", err);
    }

    console.log(`[INVENTORY SERVICE] Successfully allocated stock for all items in order ${orderId}`);
  },

  /**
   * Restores product stock when an order item is cancelled (e.g., seller rejection).
   */
  async releaseProductStock(productId: string, quantity: number) {
    console.log(`[INVENTORY SERVICE] Restoring ${quantity} units of stock for product ${productId}...`);
    await productRepository.restoreStock(productId, quantity);

    try {
      await redis.del(CACHE_KEYS.PRODUCT_DETAIL(productId));
      await invalidateCachePattern(CACHE_KEYS.PRODUCT_CATALOG_PATTERN());
    } catch (err) {
      console.error(`[CACHE INVALIDATION ERROR] Release stock (${productId}):`, err);
    }
  },

  /**
   * Fast Autocomplete Suggestions
   * Uses Redis caching with a 60-second TTL for frequent typeahead queries.
   */
  async autocomplete(query: { q: string; limit: number }) {
    const q = String(query.q ?? "").trim();
    const limit = Number(query.limit) || 10;
    const cacheKey = `products:autocomplete:${q.toLowerCase()}:${limit}`;

    return getOrSetCache(cacheKey, 60, async () => {
      return productRepository.autocomplete(q, limit);
    });
  },

  /**
   * Full Product Search
   * Supports compound text, category, seller, price, stock filters with pagination.
   */
  async search(query: {
    q?: string;
    category?: string;
    sellerId?: string;
    status?: string;
    minPrice?: number;
    maxPrice?: number;
    inStockOnly?: boolean;
    sort: "relevance" | "price_asc" | "price_desc" | "newest";
    page: number;
    limit: number;
  }) {
    const q = typeof query.q === "string" ? query.q.trim() : undefined;
    const category = query.category;
    const sellerId = query.sellerId;
    const status = query.status;
    const minPrice = query.minPrice !== undefined ? Number(query.minPrice) : undefined;
    const maxPrice = query.maxPrice !== undefined ? Number(query.maxPrice) : undefined;
    const inStockOnly = Boolean(query.inStockOnly);
    const sort = query.sort ?? "relevance";
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;
    const skip = (page - 1) * limit;

    const cacheKey = `products:search:${JSON.stringify({
      q: q?.toLowerCase().trim(),
      category,
      sellerId,
      status,
      minPrice,
      maxPrice,
      inStockOnly,
      sort,
      page,
      limit,
    })}`;

    return getOrSetCache(cacheKey, 300, async () => {
      const { items, total } = await productRepository.search({
        q: q?.trim(),
        category,
        sellerId,
        status,
        minPrice,
        maxPrice,
        inStockOnly,
        sort,
        skip,
        limit,
      });


      return {
        items,
        page: Number(page || 1),
        limit: Number(limit || 20),
        total,
        totalPages: Math.ceil(total / Number(limit || 20)),
      };
    });
  },
};


export default productService;
