import type { Role } from "./role.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
      };
      sellerId?: string;
    }
  }
}

export { };
