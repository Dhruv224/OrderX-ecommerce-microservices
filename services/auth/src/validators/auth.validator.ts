import { z } from "zod";

const passSchema = z.string().min(1, "pass is required");

export const registerSchema = z.object({
  email: z.string().email("valid email is required"),
  pass: passSchema,
  name: z.string().min(1, "name is required").optional(),
  role: z
    .enum(["USER", "SELLER"], {
      error: "role must be USER or SELLER",
    })
    .default("USER"),
});

export const loginSchema = z.object({
  email: z.string().email("valid email is required"),
  pass: passSchema,
});
