import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.resolve(import.meta.dirname, "../../../../.env") });
dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3004),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  DATABASE_URL: z.string().min(1),
  INVENTORY_GRPC_URL: z.string().min(1),
  CART_GRPC_URL: z.string().min(1),
  PAYMENT_GRPC_URL: z.string().min(1),
  INTERNAL_API_KEY: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  AUTH_SERVICE_URL: z.string().min(1),
  RABBITMQ_URI: z.string().default("amqp://admin:admin123@localhost:5672"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("[ORDER SERVICE] Invalid environment variables:");
  console.error(result.error.format());
  process.exit(1);
}

const env = result.data;
export default env;
