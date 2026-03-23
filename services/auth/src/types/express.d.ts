declare namespace Express {
  interface Request {
    user?: {
      id: string;
      role: import("@/generated/prisma/enums.js").Role;
    };
  }
}
