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
import { ECOM_EXCHANGE, INVENTORY_ROUTING_KEYS } from "../constants/index.js";

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;

const productService = {
  async create(sellerId: string, input: CreateProductInput) {
    return productRepository.create({ ...input, sellerId });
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
    return deleted;
  },

  async listPublic(query: ListProductsQuery) {
    const { page, limit } = query;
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
  },

  async getPublicById(productId: string) {
    const product = await productRepository.findById(productId);
    if (!product) {
      throw new HttpError("Product not found", 404);
    }

    const sellers = await authClient.getSellersByIds([product.sellerId]);

    return { ...product, seller: sellers[product.sellerId] ?? null };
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

    console.log(`[INVENTORY SERVICE] Successfully allocated stock for all items in order ${orderId}`);
  },

  /**
   * Restores product stock when an order item is cancelled (e.g., seller rejection).
   */
  async releaseProductStock(productId: string, quantity: number) {
    console.log(`[INVENTORY SERVICE] Restoring ${quantity} units of stock for product ${productId}...`);
    await productRepository.restoreStock(productId, quantity);
  },
};

export default productService;
