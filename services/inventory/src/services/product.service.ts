import productRepository from "@repositories/product.repository.js";
import { HttpError } from "@utils/http-error.js";
import type { z } from "zod";
import type {
  createProductSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from "@validators/product.validator.js";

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

  async update(
    sellerId: string,
    productId: string,
    input: UpdateProductInput
  ) {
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
};

export default productService;
