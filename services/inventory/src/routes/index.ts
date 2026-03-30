import { RequestHandler, Router } from "express";
import healthController from "@controllers/health.controller.js";

type AppRouteDefinition = {
  path: string;
  middlewares: RequestHandler[];
};

const healthCheckRouter = Router();

const routes: AppRouteDefinition[] = [
  {
    path: "/",
    middlewares: [healthController],
  },
];

routes.forEach(({ path, middlewares }) => {
  healthCheckRouter.use(path, ...middlewares);
});

export default healthCheckRouter;
