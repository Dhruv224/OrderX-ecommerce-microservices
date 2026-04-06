import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { isPublicRoute } from "@utils/isPublicRoute.js";
import env from "@config/env.js";

interface JwtPayload {
  id: string;
  role: string;
}

export const verifyToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const isPublic = isPublicRoute(req.method, req.path);

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    if (isPublic) return next();
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = (await jwt.verify(token, env.JWT_SECRET)) as JwtPayload;

    req.headers["x-user-id"] = payload.id;
    req.headers["x-user-role"] = payload.role;

    next();
  } catch {
    if (isPublic) return next();
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired token" });
  }
};
