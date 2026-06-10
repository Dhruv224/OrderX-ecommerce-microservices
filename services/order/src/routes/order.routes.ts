import { RequestHandler, Router } from "express";
import * as orderController from "@controllers/order.controller.js";
import healthController from "@controllers/health.controller.js";
import { controllerGuard } from "@middlewares/controller-guard.js";
import { requireRole } from "@middlewares/require-role.middleware.js";
import { Role } from "@/types/role.js";

const router = Router();

interface RouteConfig {
  method: "get" | "post" | "put" | "delete" | "patch";
  path: string;
  middlewares: RequestHandler[];
}

const routes: RouteConfig[] = [
  {
    method: "get",
    path: "/health",
    middlewares: [controllerGuard(healthController)],
  },
  {
    method: "post",
    path: "/",
    middlewares: [requireRole(Role.USER), controllerGuard(orderController.checkout)],
  },
  {
    method: "get",
    path: "/",
    middlewares: [requireRole(Role.USER), controllerGuard(orderController.getHistory)],
  },
  {
    method: "get",
    path: "/seller/items",
    middlewares: [requireRole(Role.SELLER), controllerGuard(orderController.getSellerItems)],
  },
  {
    method: "get",
    path: "/:id",
    middlewares: [requireRole(Role.USER), controllerGuard(orderController.getById)],
  },
  {
    method: "patch",
    path: "/items/:itemId/status",
    middlewares: [requireRole(Role.SELLER), controllerGuard(orderController.shipItem)],
  },
];

routes.forEach(({ method, path, middlewares }) => {
  (router as any)[method](path, ...middlewares);
});

export default router;
