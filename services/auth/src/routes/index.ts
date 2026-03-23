import { RequestHandler, Router } from "express";
import healthController from "@controllers/health.controller.js";

type AppRouteDefinition = {
  path: string;
  middlewares: RequestHandler[];
};

const appRouter = Router();

const routes: AppRouteDefinition[] = [
  {
    path: "/health",
    middlewares: [healthController],
  },
];

routes.forEach(({ path, middlewares }) => {
  appRouter.use(path, ...middlewares);
});

export default appRouter;
