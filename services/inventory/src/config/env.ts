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
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("[INVENTORY SERVICE] Invalid environment variables:");
  console.error(result.error.format());
  process.exit(1);
}

const env = result.data;
export default env;
