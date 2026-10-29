import { isValidObjectId } from "mongoose";
import { z } from "zod";

export const productStatusSchema = z.enum(["draft", "active", "archived"]);

export const createProductSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().default(""),
  price: z.number().nonnegative(),
  category: z.string().min(1),
  status: productStatusSchema.default("active"),
  stock: z.number().int().nonnegative(),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const productIdParamsSchema = z.object({
  id: z.string().refine(isValidObjectId, { message: "Invalid product id" }),
});

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const productAutocompleteQuerySchema = z.object({
  q: z.string().min(1, "Search query 'q' is required").max(100),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export const productSearchQuerySchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  sellerId: z.string().optional(),
  status: productStatusSchema.optional().default("active"),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  inStockOnly: z
    .preprocess((val) => val === "true" || val === true, z.boolean())
    .optional(),
  sort: z
    .enum(["relevance", "price_asc", "price_desc", "newest"])
    .default("relevance"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});


