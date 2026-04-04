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

router.use(requireSeller);

router.post(
  "/",
  validate(createProductSchema),
  controllerGuard(productController.create)
);

router.get(
  "/",
  validate(listProductsQuerySchema, "query"),
  controllerGuard(productController.list)
);

router.get(
  "/:id",
  validate(productIdParamsSchema, "params"),
  controllerGuard(productController.getById)
);

router.patch(
  "/:id",
  validate(productIdParamsSchema, "params"),
  validate(updateProductSchema),
  controllerGuard(productController.update)
);

router.delete(
  "/:id",
  validate(productIdParamsSchema, "params"),
  controllerGuard(productController.remove)
);

export default router;
