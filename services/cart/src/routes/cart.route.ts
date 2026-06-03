import type { RequestHandler } from "express";
import { Router } from "express";
import {
  addItem,
  getCart,
  updateItem,
  removeItem,
  clearCart,
} from "@controllers/cart.controller.js";
import healthController from "@controllers/health.controller.js";
import { requireUser } from "@middlewares/require-user.middleware.js";
import { controllerGuard } from "@middlewares/controller-guard.js";
import { validate } from "@middlewares/validate.middleware.js";
import {
  addItemSchema,
  updateItemSchema,
  productIdParamsSchema,
} from "@validators/cart.validator.js";

type CartRouteDefinition = {
  method: "get" | "post" | "put" | "delete";
  path: string;
  middlewares: RequestHandler[];
};

const cartRouter = Router();

const routes: CartRouteDefinition[] = [
  {
    method: "get",
    path: "/health",
    middlewares: [controllerGuard(healthController)],
  },
  {
    method: "post",
    path: "/items",
    middlewares: [
      requireUser,
      validate(addItemSchema, "body"),
      controllerGuard(addItem),
    ],
  },
  {
    method: "get",
    path: "/",
    middlewares: [
      requireUser,
      controllerGuard(getCart),
    ],
  },
  {
    method: "put",
    path: "/items/:productId",
    middlewares: [
      requireUser,
      validate(productIdParamsSchema, "params"),
      validate(updateItemSchema, "body"),
      controllerGuard(updateItem),
    ],
  },
  {
    method: "delete",
    path: "/items/:productId",
    middlewares: [
      requireUser,
      validate(productIdParamsSchema, "params"),
      controllerGuard(removeItem),
    ],
  },
  {
    method: "delete",
    path: "/",
    middlewares: [
      requireUser,
      controllerGuard(clearCart),
    ],
  },
];

routes.forEach(({ method, path, middlewares }) => {
  cartRouter[method](path, ...middlewares);
});

export default cartRouter;
