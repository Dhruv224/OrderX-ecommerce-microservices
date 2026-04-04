import { isValidObjectId } from "mongoose";
import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().default(""),
  price: z.number().nonnegative(),
  category: z.string().min(1),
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
