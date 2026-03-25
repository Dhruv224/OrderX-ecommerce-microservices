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
  if (isPublicRoute(req.method, req.path)) {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = (await jwt.verify(token, env.JWT_SECRET)) as JwtPayload;

    console.log({ payload });

    req.headers["x-user-id"] = payload.id;
    req.headers["x-user-role"] = payload.role;

    next();
  } catch {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired token" });
  }
};
