import express from "express";
import { errorHandler } from "@middleware/error-handler.js";
import { verifyToken } from "@middleware/verifyToken.js";
import healthController from "@controllers/health.controller.js";
import { authProxy, inventoryProxy } from "@proxy/index.js";

const app = express();

app.use((req, _res, next) => {
  console.log("[API GATEWAY] Request received", req.method, req.url);
  next();
});

const apiRouter = express.Router();

apiRouter.get("/health", express.json(), healthController);

// Block internal service-to-service routes from external access
apiRouter.use("/auth/internal", (_req, res) => {
  res.status(403).json({ success: false, message: "Forbidden" });
});

apiRouter.use(verifyToken);
apiRouter.use("/auth", authProxy);
apiRouter.use("/inventory", inventoryProxy);

app.use("/api", apiRouter);

app.use((_req, _res, next) => {
  const error = new Error("Route not found");
  (error as Error & { statusCode?: number }).statusCode = 404;
  next(error);
});

app.use(errorHandler);

export default app;
