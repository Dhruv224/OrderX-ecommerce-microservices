import { z } from "zod";

export const addItemSchema = z.object({
  productId: z
    .string()
    .min(1, "productId is required")
    .regex(/^[0-9a-fA-F]{24}$/, "invalid product id"),
  quantity: z
    .number()
    .int("quantity must be an integer")
    .min(1, "quantity must be at least 1"),
  sellerId: z
    .string()
    .min(1, "sellerId is required"),
});

export const updateItemSchema = z.object({
  quantity: z
    .number()
    .int("quantity must be an integer")
    .min(1, "quantity must be at least 1"),
});

export const productIdParamsSchema = z.object({
  productId: z
    .string()
    .min(1, "productId is required")
    .regex(/^[0-9a-fA-F]{24}$/, "invalid product id"),
});
