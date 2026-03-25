import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

/**
 * Loads `.env` from both the monorepo root and the service's own directory,
 * validates against the provided Zod schema, and exits on failure.
 */
export const createEnv = <T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  serviceName: string
): z.infer<z.ZodObject<T>> => {
  dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
  dotenv.config();

  const result = schema.safeParse(process.env);

  if (!result.success) {
    console.error(`[${serviceName}] Invalid environment variables:`);
    console.error(result.error.format());
    process.exit(1);
  }

  return result.data;
};
