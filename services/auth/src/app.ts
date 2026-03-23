import express from "express";
import appRouter from "@routes/index.js";
import authRouter from "@routes/auth.route.js";
import { errorHandler } from "@middlewares/error-handler.js";

const app = express();

app.use(express.json());

app.use("/", appRouter);
app.use("/auth", authRouter);

app.use((_, __, next) => {
  const error = new Error("Route not found");
  (error as Error & { statusCode?: number }).statusCode = 404;
  next(error);
});

app.use(errorHandler);

export default app;
