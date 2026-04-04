import express from "express";
import healthCheckRouter from "@routes/index.js";
import productRouter from "@routes/product.routes.js";
import { errorHandler } from "@middlewares/error-handler.js";

const app = express();

app.use(express.json());

app.use((req, res, next) => {
  console.log("[INVENTORY SERVICE] Request received", req.method, req.url);
  next();
});

app.use("/api/inventory/health", healthCheckRouter);
app.use("/api/inventory/products", productRouter);

app.use((_, __, next) => {
  const error = new Error("Route not found in inventory");
  (error as Error & { statusCode?: number }).statusCode = 404;
  next(error);
});

app.use(errorHandler);

export default app;
