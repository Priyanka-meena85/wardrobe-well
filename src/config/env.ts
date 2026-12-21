import "server-only";
import { z } from "zod";

/**
 * Server environment, validated once on first use.
 * Only variables needed by implemented milestones are required; integration
 * credentials stay optional until their module is built.
 */
const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3470"),

  MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI is required")
    .refine((v) => v.startsWith("mongodb://") || v.startsWith("mongodb+srv://"), {
      message: "MONGODB_URI must be a mongodb:// or mongodb+srv:// connection string",
    }),
  MONGODB_DB_NAME: z.string().min(1).optional(),

  AUTH_SECRET: z
    .string()
    .min(32, "AUTH_SECRET must be at least 32 characters")
    .refine(
      (v) => new Set(v).size >= 10 && !/change.?me|example|secret.?key|password/i.test(v),
      "AUTH_SECRET looks like a placeholder; generate a random one (openssl rand -base64 48)",
    ),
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

  /** "true": staff must turn on two-step verification before they can use the admin area. */
  REQUIRE_STAFF_MFA: z.enum(["true", "false"]).default("false"),

  /** Public site-verification tokens from Google Search Console and Bing Webmaster Tools. */
  GOOGLE_SITE_VERIFICATION: z.string().min(1).optional(),
  BING_SITE_VERIFICATION: z.string().min(1).optional(),

  /** Email (Resend). Without a key, emails are not sent and stay queued. */
  RESEND_API_KEY: z.string().min(1).optional(),
  /** e.g. "HOUSE OF D'SEEHRA <orders@yourdomain.com>": the domain must be verified in Resend. */
  EMAIL_FROM: z.string().min(3).optional(),
  /** WhatsApp Business Cloud API. Business-initiated messages must use pre-approved templates. */
  WHATSAPP_TOKEN: z.string().min(1).optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().min(1).optional(),
  /** Name of your approved authentication (OTP) template. */
  WHATSAPP_OTP_TEMPLATE: z.string().min(1).optional(),
  /** Bearer secret for POST /api/v1/internal/cron. Without it the endpoint is disabled. */
  CRON_SECRET: z.string().min(24).optional(),

  /** AI stylist and copy drafting. Without a key the stylist falls back to simple matching. */
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  OPENAI_API_KEY: z.string().min(1).optional(),
  OPENAI_MODEL: z.string().min(1).default("gpt-4o-mini"),
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_MODEL: z.string().min(1).default("gemini-2.5-flash-lite"),
  OLLAMA_API_KEY: z.string().min(1).optional(),
  OLLAMA_BASE_URL: z.url().default("https://ollama.com/v1"),
  OLLAMA_MODEL: z.string().min(1).default("gpt-oss:120b"),
  /** Force one provider; otherwise the first configured of anthropic, openai, gemini, ollama is used. */
  AI_PROVIDER: z.enum(["anthropic", "openai", "gemini", "ollama"]).optional(),
  AI_MODEL: z.string().min(1).default("claude-sonnet-5-5"),

  /** Printed on tax invoices. Placeholders until the business details are confirmed. */
  SELLER_NAME: z.string().default("HOUSE OF D'SEEHRA"),
  SELLER_GSTIN: z.string().optional(),
  SELLER_ADDRESS: z.string().default(""),
  /** State the goods ship from; decides CGST+SGST versus IGST. */
  SELLER_STATE: z.string().default("Rajasthan"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export class ServerEnvError extends Error {
  readonly invalidKeys: string[];
  constructor(message: string, invalidKeys: string[]) {
    super(message);
    this.name = "ServerEnvError";
    this.invalidKeys = invalidKeys;
  }
}

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const normalized: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (typeof v === "string" && v.trim() === "" && k !== "SELLER_ADDRESS") {
      normalized[k] = undefined;
    } else {
      normalized[k] = v;
    }
  }
  const parsed = serverEnvSchema.safeParse(normalized);
  if (!parsed.success) {
    const invalidKeys = [
      ...new Set(parsed.error.issues.map((issue) => issue.path.join(".")).filter(Boolean)),
    ];
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new ServerEnvError(`Invalid server environment configuration:\n${details}`, invalidKeys);
  }
  cached = parsed.data;
  return cached;
}

/** Test helper: forget the parsed env so tests can change process.env. */
export function resetServerEnvCache() {
  cached = undefined;
}
