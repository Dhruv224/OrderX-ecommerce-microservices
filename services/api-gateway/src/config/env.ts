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
  JWT_SECRET: z.string().min(1),
  AUTH_SERVICE_URL: z.string().url(),
  INVENTORY_SERVICE_URL: z.string().url(),
  ORDER_SERVICE_URL: z.string().url(),
  CART_SERVICE_URL: z.string().url(),
  PAYMENT_SERVICE_URL: z.string().url(),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("[API GATEWAY] Invalid environment variables:");
  console.error(result.error.format());
  process.exit(1);
}

const env = result.data;
export default env;
