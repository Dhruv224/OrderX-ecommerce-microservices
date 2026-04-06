import { RequestHandler } from "express";
import env from "@config/env.js";
import { HttpError } from "@utils/http-error.js";

export const requireInternalKey: RequestHandler = (req, _res, next) => {
  const key = req.headers["x-internal-api-key"];

  if (key !== env.INTERNAL_API_KEY) {
    next(new HttpError("Forbidden", 403));
    return;
  }

  next();
};
