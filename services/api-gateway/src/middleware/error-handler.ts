import { NextFunction, Request, Response } from "express";

type ErrorWithStatusCode = Error & { statusCode?: number };

export const errorHandler = (
  error: ErrorWithStatusCode,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  const statusCode = error.statusCode ?? 500;
  const message =
    statusCode === 500
      ? "Internal server error from api gateway"
      : error.message;

  return res.status(statusCode).json({
    success: false,
    message,
  });
};
