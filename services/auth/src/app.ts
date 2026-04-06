import express from "express";
import healthCheckRouter from "@routes/index.js";
import authRouter from "@routes/auth.route.js";
import internalRouter from "@routes/internal.route.js";
import { errorHandler } from "@middlewares/error-handler.js";

const app = express();

app.use(express.json());

app.use((req, _res, next) => {
  console.log("[AUTH SERVICE] Request received", req.method, req.url);
  next();
});

app.use("/api/auth/health", healthCheckRouter);
app.use("/api/auth", authRouter);
app.use("/api/auth/internal", internalRouter);

app.use((_, __, next) => {
  const error = new Error("Route not found in auth");
  (error as Error & { statusCode?: number }).statusCode = 404;
  next(error);
});

app.use(errorHandler);

export default app;
