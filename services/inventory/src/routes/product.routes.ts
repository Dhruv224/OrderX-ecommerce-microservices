import { Router } from "express";
import * as productController from "@controllers/product.controller.js";
import { controllerGuard } from "@middlewares/controller-guard.js";
import { requireSeller } from "@middlewares/require-seller.middleware.js";
import { validate } from "@middlewares/validate.middleware.js";
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamsSchema,
  updateProductSchema,
} from "@validators/product.validator.js";

const router = Router();

// ── Public routes (no auth required) ──

router.get(
  "/",
  validate(listProductsQuerySchema, "query"),
  controllerGuard(productController.listPublic)
);

// ── Seller-only routes ──
// "mine" must be defined BEFORE "/:id" so Express doesn't match it as a param

router.get(
  "/mine",
  requireSeller,
  validate(listProductsQuerySchema, "query"),
  controllerGuard(productController.list)
);

// Public single product (after /mine, before seller write routes)
router.get(
  "/:id",
  validate(productIdParamsSchema, "params"),
  controllerGuard(productController.getPublicById)
);

router.post(
  "/",
  requireSeller,
  validate(createProductSchema),
  controllerGuard(productController.create)
);

router.patch(
  "/:id",
  requireSeller,
  validate(productIdParamsSchema, "params"),
  validate(updateProductSchema),
  controllerGuard(productController.update)
);

router.delete(
  "/:id",
  requireSeller,
  validate(productIdParamsSchema, "params"),
  controllerGuard(productController.remove)
);

export default router;
