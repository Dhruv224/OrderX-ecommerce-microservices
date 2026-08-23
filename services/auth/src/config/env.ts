import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.resolve(import.meta.dirname, "../../../../.env") });
dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  INTERNAL_API_KEY: z.string().min(1),
  PAYMENT_GRPC_URL: z.string().default("payment:50051"),
  REDIS_HOST: z.string().default("redis"),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional(),
  SERVICE_NAME: z.string().default("auth"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("[AUTH SERVICE] Invalid environment variables:");
  console.error(result.error.format());
  process.exit(1);
}

const env = result.data;
export default env;
