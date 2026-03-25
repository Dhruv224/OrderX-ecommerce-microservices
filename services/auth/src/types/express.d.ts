declare namespace Express {
  interface Request {
    user?: {
      id: string;
      role: import("./role.js").Role;
    };
  }
}
