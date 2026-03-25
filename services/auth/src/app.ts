import express from "express";
import { createErrorHandler, HttpError } from "@ecom/shared";
import healthCheckRouter from "@routes/index.js";
import authRouter from "@routes/auth.route.js";

const app = express();

app.use(express.json());

app.use("/auth/health", healthCheckRouter);
app.use("/auth", authRouter);

app.use((_, __, next) => {
  next(new HttpError("Route not found in auth", 404));
});

app.use(createErrorHandler("auth service"));

export default app;
