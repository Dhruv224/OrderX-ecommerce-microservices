import { NextFunction, Request, Response } from "express";
import { HttpError } from "@utils/http-error.js";
import { Role } from "@/types/role.js";

export const requireAuth = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const userId = req.headers["x-user-id"];
  const userRole = req.headers["x-user-role"];

  if (!userId || !userRole) {
    return next(new HttpError("Unauthorized", 401));
  }

  req.user = { id: userId as string, role: userRole as Role };
  return next();
};

export const requireSeller = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  if (!req.user || req.user.role !== Role.SELLER) {
    return next(new HttpError("Forbidden: Access restricted to sellers only", 403));
  }
  return next();
};
