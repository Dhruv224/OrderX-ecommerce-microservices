import { z } from "zod";
import { createEnv } from "@ecom/shared";

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  JWT_SECRET: z.string().min(1),
  AUTH_SERVICE_URL: z.string().url(),
  INVENTORY_SERVICE_URL: z.string().url(),
  ORDER_SERVICE_URL: z.string().url(),
});

const env = createEnv(envSchema, "API GATEWAY");
export default env;
