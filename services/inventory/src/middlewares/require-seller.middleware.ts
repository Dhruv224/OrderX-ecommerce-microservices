import { RequestHandler } from "express";
import { HttpError } from "@utils/http-error.js";

const SELLER_ROLE = "SELLER";

export const requireSeller: RequestHandler = (req, _res, next) => {
  const userId = req.headers["x-user-id"];
  const role = req.headers["x-user-role"];

  if (!userId || typeof userId !== "string") {
    next(new HttpError("Unauthorized", 401));
    return;
  }

  if (role !== SELLER_ROLE) {
    next(new HttpError("Only sellers can manage products", 403));
    return;
  }

  req.sellerId = userId;
  next();
};
