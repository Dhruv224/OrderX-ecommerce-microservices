import express from "express";
import router from "@routes/index.js";
import { errorHandler } from "@middlewares/error-handler.js";

const app = express();

app.use(express.json());

app.use((req, _res, next) => {
  console.log("[ORDER SERVICE] Request received", req.method, req.url);
  next();
});

// Support both singular and plural prefixes for routing safety
app.use(["/api/orders", "/api/order"], router);

app.use((_, __, next) => {
  const error = new Error("Route not found in order service");
  (error as Error & { statusCode?: number }).statusCode = 404;
  next(error);
});

app.use(errorHandler);

export default app;
