import { NextFunction, Request, Response } from "express";
import { HttpError, Role } from "@ecom/shared";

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
