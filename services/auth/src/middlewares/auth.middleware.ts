import { NextFunction, Request, Response } from "express";
import { verifyAuthToken } from "@utils/token.js";
import { HttpError } from "@utils/http-error.js";

export const requireAuth = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return next(new HttpError("Unauthorized", 401));
  }

  const token = authHeader.replace("Bearer ", "").trim();
  const payload = verifyAuthToken(token);

  if (!payload) {
    return next(new HttpError("Unauthorized", 401));
  }

  req.user = { id: payload.sub, role: payload.role };
  return next();
};
