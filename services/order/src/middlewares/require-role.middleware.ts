import type { NextFunction, Request, Response } from "express";
import { HttpError } from "@utils/http-error.js";
import { Role } from "@/types/role.js";

export const requireRole = (allowedRoles: Role | Role[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const userId = req.headers["x-user-id"];
    const userRole = req.headers["x-user-role"];

    if (!userId || !userRole) {
      return next(new HttpError("Unauthorized", 401));
    }

    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    if (!roles.includes(userRole as Role)) {
      return next(new HttpError(`Forbidden: Access denied for role ${userRole}`, 403));
    }

    req.user = { id: userId as string, role: userRole as Role };
    return next();
  };
};
