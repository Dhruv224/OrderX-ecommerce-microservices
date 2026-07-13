import express from "express";
import router from "@routes/index.js";
import { errorHandler } from "@middlewares/error-handler.js";

const app = express();

app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      if (req.originalUrl.startsWith("/api/payments/webhook")) {
        req.rawBody = buf;
      }
    },
  })
);

app.use((req, _res, next) => {
  console.log("[PAYMENT SERVICE] Request received", req.method, req.url);
  next();
});

app.use("/api/payments", router);

app.use((_, __, next) => {
  const error = new Error("Route not found in payment");
  (error as Error & { statusCode?: number }).statusCode = 404;
  next(error);
});

app.use(errorHandler);

export default app;
