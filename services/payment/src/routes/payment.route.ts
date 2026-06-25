import type { RequestHandler } from "express";
import { Router } from "express";
import healthController from "@controllers/health.controller.js";
import { controllerGuard } from "@middlewares/controller-guard.js";

type PaymentRouteDefinition = {
  method: "get" | "post" | "put" | "delete";
  path: string;
  middlewares: RequestHandler[];
};

const paymentRouter = Router();

const routes: PaymentRouteDefinition[] = [
  {
    method: "get",
    path: "/health",
    middlewares: [controllerGuard(healthController)],
  },
];

routes.forEach(({ method, path, middlewares }) => {
  (paymentRouter as any)[method](path, ...middlewares);
});

export default paymentRouter;
