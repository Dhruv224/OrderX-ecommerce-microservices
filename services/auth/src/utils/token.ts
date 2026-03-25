import jwt from "jsonwebtoken";
import env from "@config/env.js";
import { Role } from "@/generated/prisma/enums.js";

export type AuthTokenPayload = {
  id: string;
  role: Role;
};

const isRole = (value: unknown): value is Role =>
  value === Role.USER || value === Role.SELLER;

export const createAuthToken = (payload: AuthTokenPayload): string => {
  return jwt.sign({ id: payload.id, role: payload.role }, env.JWT_SECRET, {
    expiresIn: "1d",
  });
};

export const verifyAuthToken = (token: string): AuthTokenPayload | null => {
  try {
    const parsedPayload = jwt.verify(token, env.JWT_SECRET) as {
      id?: string;
      role?: unknown;
    };

    if (!parsedPayload.id || !isRole(parsedPayload.role)) {
      return null;
    }

    return { id: parsedPayload.id, role: parsedPayload.role };
  } catch {
    return null;
  }
};
