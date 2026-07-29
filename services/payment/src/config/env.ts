import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.resolve(import.meta.dirname, "../../../../.env") });
dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3005),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  INTERNAL_API_KEY: z.string().min(1),
  GRPC_PORT: z.coerce.number().default(50051),
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  DEFAULT_COMMISSION_PERCENTAGE: z.coerce.number().default(0),
  RABBITMQ_URI: z.string().default("amqp://admin:admin@rabbitmq:5672"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("[PAYMENT SERVICE] Invalid environment variables:");
  console.error(result.error.format());
  process.exit(1);
}

const env = result.data;
export default env;
