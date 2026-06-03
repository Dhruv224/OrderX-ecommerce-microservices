import express from "express";
import { errorHandler } from "@middleware/error-handler.js";
import router from "@routes/index.js";

const app = express();

app.use((req, _res, next) => {
  console.log("[API GATEWAY] Request received", req.method, req.url);
  next();
});

app.use("/api", router);

app.use((_req, _res, next) => {
  const error = new Error("Route not found");
  (error as Error & { statusCode?: number }).statusCode = 404;
  next(error);
});

app.use(errorHandler);

export default app;
