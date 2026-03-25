import express from "express";
import { errorHandler } from "@middleware/error-handler.js";
import { verifyToken } from "@middleware/verifyToken.js";
import healthController from "@controllers/health.controller.js";
import { authProxy } from "@proxy/index.js";

const app = express();

app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

app.get("/health", healthController);

app.use(verifyToken);

app.use("/auth", authProxy);

app.use(express.json());

app.use((_req, _res, next) => {
  const error = new Error("Route not found");
  (error as Error & { statusCode?: number }).statusCode = 404;
  next(error);
});

app.use(errorHandler);

export default app;
