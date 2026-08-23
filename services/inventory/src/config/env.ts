import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.resolve(import.meta.dirname, "../../../../.env") });
dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3002),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI is required (e.g. MongoDB Atlas connection string)"),
  AUTH_SERVICE_URL: z.string().url("AUTH_SERVICE_URL is required"),
  INTERNAL_API_KEY: z.string().min(1, "INTERNAL_API_KEY is required"),
  GRPC_PORT: z.coerce.number().default(50051),
  RABBITMQ_URI: z.string().default("amqp://admin:admin@rabbitmq:5672"),
  REDIS_HOST: z.string().default("redis"),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional(),
  SERVICE_NAME: z.string().default("inventory"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("[INVENTORY SERVICE] Invalid environment variables:");
  console.error(result.error.format());
  process.exit(1);
}

const env = result.data;
export default env;
