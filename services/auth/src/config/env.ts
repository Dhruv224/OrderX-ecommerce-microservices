import { z } from "zod";
import { createEnv } from "@ecom/shared";

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(1),
});

const env = createEnv(envSchema, "AUTH SERVICE");
export default env;
