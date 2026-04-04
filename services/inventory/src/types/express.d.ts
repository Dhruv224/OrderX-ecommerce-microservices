declare global {
  namespace Express {
    interface Request {
      sellerId?: string;
    }
  }
}

export {};
