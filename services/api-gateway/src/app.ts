import express from "express";
import { createErrorHandler, HttpError } from "@ecom/shared";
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
  next(new HttpError("Route not found", 404));
});

app.use(createErrorHandler("api gateway"));

export default app;
