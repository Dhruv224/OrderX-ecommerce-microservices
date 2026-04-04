import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { HttpError } from "@utils/http-error.js";

type ErrorWithStatusCode = Error & { statusCode?: number };

export const errorHandler = (
  error: ErrorWithStatusCode,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (error instanceof HttpError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  if (error instanceof ZodError) {
    const issue = error.issues[0];
    return res.status(400).json({
      success: false,
      message: issue?.message ?? "Validation failed",
    });
  }

  const statusCode = error.statusCode ?? 500;
  console.log({ error });
  const message =
    statusCode === 500
      ? "Internal server error from inventory service"
      : error.message;

  return res.status(statusCode).json({
    success: false,
    message,
  });
};
