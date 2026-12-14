import { z } from "zod";

/** Mirrors backend LoginDto: email (<=254), password (1..72). */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required")
    .max(254, "Email address is too long")
    .pipe(z.email("Enter a valid email address"))
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Password is required").max(72, "Password cannot exceed 72 characters"),
});

export type LoginInput = z.input<typeof loginSchema>;
