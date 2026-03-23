import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  DATABASE_URL: z.string().min(1),
  AUTH_TOKEN_SECRET: z.string().min(1).default("auth-dev-secret"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("[AUTH SERVICE] Invalid environment variables:");
  console.error(result.error.format());
  process.exit(1);
}

const env = result.data;
export default env;
