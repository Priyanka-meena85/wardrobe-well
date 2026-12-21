import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address").max(254));

/** NIST-style: length over composition rules. Upper bound guards bcrypt's 72-byte limit. */
export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(72, "Use at most 72 characters");

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(120),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  // No strength rule on login: never reveal policy through the sign-in form.
  password: z.string().min(1, "Enter your password").max(72),
  /** Authenticator or recovery code, only needed when the account has two-step verification. */
  code: z.string().trim().max(20).optional(),
  next: z.string().optional(),
  /** Which login surface this came from. Unset (customer /login) accepts any account type. */
  portal: z.enum(["staff", "owner"]).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
