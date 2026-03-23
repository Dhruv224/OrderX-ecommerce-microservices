import jwt from "jsonwebtoken";
import env from "@config/env.js";
import { Role } from "@/generated/prisma/enums.js";

export type AuthTokenPayload = {
  sub: string;
  role: Role;
};

const isRole = (value: unknown): value is Role =>
  value === Role.USER || value === Role.SELLER;

export const createAuthToken = (payload: AuthTokenPayload): string => {
  return jwt.sign(
    { sub: payload.sub, role: payload.role },
    env.AUTH_TOKEN_SECRET,
    {
      expiresIn: "1d",
    }
  );
};

export const verifyAuthToken = (token: string): AuthTokenPayload | null => {
  try {
    const parsedPayload = jwt.verify(token, env.AUTH_TOKEN_SECRET) as {
      sub?: string;
      role?: unknown;
    };

    if (!parsedPayload.sub || !isRole(parsedPayload.role)) {
      return null;
    }

    return { sub: parsedPayload.sub, role: parsedPayload.role };
  } catch {
    return null;
  }
};
