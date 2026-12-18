import "server-only";
import { z } from "zod";

/**
 * Server environment, validated once on first use.
 * Only variables needed by implemented milestones are required; integration
 * credentials stay optional until their module is built.
 */
const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),

  MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI is required")
    .refine((v) => v.startsWith("mongodb://") || v.startsWith("mongodb+srv://"), {
      message: "MONGODB_URI must be a mongodb:// or mongodb+srv:// connection string",
    }),
  MONGODB_DB_NAME: z.string().min(1).optional(),

  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  AUTH_SESSION_DAYS: z.coerce.number().int().min(1).max(90).default(30),

  /** cloudinary://<api_key>:<api_secret>@<cloud_name>. Optional so the app runs without uploads. */
  CLOUDINARY_URL: z
    .string()
    .regex(
      /^cloudinary:\/\/\d+:[^@:\s]+@[a-z0-9_-]+$/i,
      "CLOUDINARY_URL must look like cloudinary://key:secret@cloud",
    )
    .optional(),
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: z.string().min(1).optional(),

  /** Razorpay. Without these, online payment is unavailable (never faked in production). */
  RAZORPAY_KEY_ID: z.string().min(1).optional(),
  RAZORPAY_KEY_SECRET: z.string().min(1).optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(1).optional(),

  /**
   * Local testing only: "mock" swaps the gateway for an in-process fake. Refused unless
   * NEXT_PUBLIC_APP_URL is localhost, so it can never run on a real deployment.
   */
  PAYMENT_GATEWAY: z.enum(["razorpay", "mock"]).optional(),
  /** Local testing only: "console" prints COD OTPs to the server log instead of sending them. */
  NOTIFY_MODE: z.enum(["console"]).optional(),

  /** Printed on tax invoices. Placeholders until the business details are confirmed. */
  SELLER_NAME: z.string().default("wardrobe well"),
  SELLER_GSTIN: z.string().optional(),
  SELLER_ADDRESS: z.string().default(""),
  /** State the goods ship from; decides CGST+SGST versus IGST. */
  SELLER_STATE: z.string().default("Rajasthan"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid server environment configuration:\n${details}`);
  }
  cached = parsed.data;
  return cached;
}

/** Test helper: forget the parsed env so tests can change process.env. */
export function resetServerEnvCache() {
  cached = undefined;
}
