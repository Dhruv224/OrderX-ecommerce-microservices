import { Request, Response } from "express";
import type { z } from "zod";
import productService from "@services/product.service.js";
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamsSchema,
  productAutocompleteQuerySchema,
  productSearchQuerySchema,
  updateProductSchema,
} from "@validators/product.validator.js";

export const create = async (req: Request, res: Response) => {
  const body = req.body as z.infer<typeof createProductSchema>;
  const product = await productService.create(req.sellerId!, body);

  return res.status(201).json({
    success: true,
    message: "Product created",
    data: product,
  });
};

export const list = async (req: Request, res: Response) => {
  const query = req.query as unknown as z.infer<typeof listProductsQuerySchema>;
  const data = await productService.list(req.sellerId!, query);

  return res.status(200).json({
    success: true,
    data,
  });
};

export const getById = async (req: Request, res: Response) => {
  const { id } = req.params as z.infer<typeof productIdParamsSchema>;
  const product = await productService.getById(req.sellerId!, id);

  return res.status(200).json({ success: true, data: product });
};

export const update = async (req: Request, res: Response) => {
  const { id } = req.params as z.infer<typeof productIdParamsSchema>;
  const body = req.body as z.infer<typeof updateProductSchema>;
  const product = await productService.update(req.sellerId!, id, body);

  return res.status(200).json({
    success: true,
    message: "Product updated",
    data: product,
  });
};

export const remove = async (req: Request, res: Response) => {
  const { id } = req.params as z.infer<typeof productIdParamsSchema>;
  const deleted = await productService.remove(req.sellerId!, id);

  return res.status(200).json({
    success: true,
    message: "Product deleted",
    data: deleted,
  });
};

export const listPublic = async (req: Request, res: Response) => {
  const query = req.query as unknown as z.infer<typeof listProductsQuerySchema>;
  const data = await productService.listPublic(query);

  console.log({ data: JSON.stringify(data, null, 2) });

  return res.status(200).json({ success: true, data });
};

export const getPublicById = async (req: Request, res: Response) => {
  const { id } = req.params as z.infer<typeof productIdParamsSchema>;
  const product = await productService.getPublicById(id);

  return res.status(200).json({ success: true, data: product });
};

export const getHotspotById = async (req: Request, res: Response) => {
  const { id } = req.params as z.infer<typeof productIdParamsSchema>;
  const product = await productService.getHotspotById(id);

  return res.status(200).json({ success: true, data: product });
};

/**
 * Fast Autocomplete / Typeahead Controller Handler
 */
export const autocomplete = async (req: Request, res: Response) => {
  const query = req.query as unknown as z.infer<typeof productAutocompleteQuerySchema>;
  const data = await productService.autocomplete(query);

  return res.status(200).json({ success: true, data });
};

/**
 * Full Search Controller Handler
 */
export const search = async (req: Request, res: Response) => {
  const query = req.query as unknown as z.infer<typeof productSearchQuerySchema>;
  const data = await productService.search(query);

  return res.status(200).json({ success: true, data });
};

