import type { NextFunction, Request, Response } from "express";
import { HttpError } from "@utils/http-error.js";
import { Role } from "@/types/role.js";

const USER_ROLE = Role.USER;

export const requireUser = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const userId = req.headers["x-user-id"];
  const userRole = req.headers["x-user-role"];

  if (!userId || !userRole) {
    return next(new HttpError("Unauthorized", 401));
  }

  if (userRole !== USER_ROLE) {
    return next(new HttpError("Forbidden: Only users can manage cart", 403));
  }

  req.user = { id: userId as string, role: userRole as Role };
  return next();
};
