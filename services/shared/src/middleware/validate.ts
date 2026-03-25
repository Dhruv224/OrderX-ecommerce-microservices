import { RequestHandler } from "express";
import { z } from "zod";

export type ValidationSource = "body" | "query" | "params";

/**
 * Validates `req.body` | `req.query` | `req.params` with a Zod schema.
 * Parsed output overwrites the same request source for the next handlers.
 */
export const validate = <T extends z.ZodTypeAny>(
  schema: T,
  source: ValidationSource = "body"
): RequestHandler => {
  return (req, _res, next) => {
    try {
      const parsed = schema.parse(req[source]) as z.infer<T>;
      req[source] = parsed;
      next();
    } catch (error) {
      next(error);
    }
  };
};
