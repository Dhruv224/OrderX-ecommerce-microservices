import { Router } from "express";
import * as productController from "@controllers/product.controller.js";
import healthController from "@controllers/health.controller.js";
import { controllerGuard } from "@middlewares/controller-guard.js";
import { requireSeller } from "@middlewares/require-seller.middleware.js";
import { validate } from "@middlewares/validate.middleware.js";
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamsSchema,
  productAutocompleteQuerySchema,
  productSearchQuerySchema,
  updateProductSchema,
} from "@validators/product.validator.js";

const router = Router();

// ── Health check ──
router.get(
  "/health",
  controllerGuard(healthController)
);

// ── Public routes (no auth required) ──

router.get(
  "/products",
  validate(listProductsQuerySchema, "query"),
  controllerGuard(productController.listPublic)
);

// Autocomplete / Typeahead
router.get(
  "/products/autocomplete",
  validate(productAutocompleteQuerySchema, "query"),
  controllerGuard(productController.autocomplete)
);

// Full Search
router.get(
  "/products/search",
  validate(productSearchQuerySchema, "query"),
  controllerGuard(productController.search)
);

// ── Seller-only routes ──
// Static sub-paths must be defined BEFORE "/:id" so Express doesn't match them as a param

router.get(
  "/products/mine",
  requireSeller,
  validate(listProductsQuerySchema, "query"),
  controllerGuard(productController.list)
);

// Hotspot product route (uses Soft TTL + Async Background Refresh for Cache Breakdown protection)
router.get(
  "/products/hotspot/:id",
  validate(productIdParamsSchema, "params"),
  controllerGuard(productController.getHotspotById)
);

// Public single product (after /mine and /hotspot, before seller write routes)
router.get(
  "/products/:id",
  validate(productIdParamsSchema, "params"),
  controllerGuard(productController.getPublicById)
);

router.post(
  "/products",
  requireSeller,
  validate(createProductSchema),
  controllerGuard(productController.create)
);

router.patch(
  "/products/:id",
  requireSeller,
  validate(productIdParamsSchema, "params"),
  validate(updateProductSchema),
  controllerGuard(productController.update)
);

router.delete(
  "/products/:id",
  requireSeller,
  validate(productIdParamsSchema, "params"),
  controllerGuard(productController.remove)
);

export default router;
