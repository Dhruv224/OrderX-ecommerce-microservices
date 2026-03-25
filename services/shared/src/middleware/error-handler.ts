import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

type ErrorWithStatusCode = Error & { statusCode?: number };

export const createErrorHandler = (serviceName: string) => {
  return (
    error: ErrorWithStatusCode,
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    if (error instanceof ZodError) {
      const issue = error.issues[0];
      return res.status(400).json({
        success: false,
        message: issue?.message ?? "Validation failed",
      });
    }

    const statusCode = error.statusCode ?? 500;
    const message =
      statusCode === 500
        ? `Internal server error from ${serviceName}`
        : error.message;

    return res.status(statusCode).json({
      success: false,
      message,
    });
  };
};
