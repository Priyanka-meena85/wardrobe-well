import "server-only";
import { getServerEnv } from "@/config/env";
import { AppError } from "@/lib/api/errors";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Marketing mail carries a one-click unsubscribe link. */
  unsubscribeUrl?: string;
};

export interface MessageProvider {
  email: boolean;
  whatsapp: boolean;
  sendEmail(m: EmailMessage): Promise<{ id: string }>;
  /** Authentication (OTP) template: the code goes in the body and on the copy-code button. */
  sendWhatsAppOtp(to: string, code: string): Promise<{ id: string }>;
}

const isLocal = (url: string) => {
  try {
    return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
  } catch {
    return false;
  }
};

/**
 * Real providers, written to Resend's and Meta's public API docs.
 * NOT yet exercised against live accounts.
 */
class LiveProvider implements MessageProvider {
  constructor(private readonly env: ReturnType<typeof getServerEnv>) {}
  get email() {
    return !!(this.env.RESEND_API_KEY && this.env.EMAIL_FROM);
  }
  get whatsapp() {
    return !!(
      this.env.WHATSAPP_TOKEN &&
      this.env.WHATSAPP_PHONE_NUMBER_ID &&
      this.env.WHATSAPP_OTP_TEMPLATE
    );
  }
  async sendEmail(m: EmailMessage) {
    if (!this.email) throw new AppError("CONFLICT", "Email is not configured");
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.env.EMAIL_FROM,
        to: [m.to],
        subject: m.subject,
        html: m.html,
        text: m.text,
        ...(m.unsubscribeUrl
          ? {
              headers: {
                "List-Unsubscribe": `<${m.unsubscribeUrl}>`,
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
              },
            }
          : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const j = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok || !j.id)
      throw new Error(`Email provider refused: ${j.message ?? res.status}`);
    return { id: j.id };
  }
  async sendWhatsAppOtp(to: string, code: string) {
    if (!this.whatsapp) throw new AppError("CONFLICT", "WhatsApp is not configured");
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${this.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.env.WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: to.replace(/^\+/, ""),
          type: "template",
          template: {
            name: this.env.WHATSAPP_OTP_TEMPLATE,
            language: { code: "en" },
            components: [
              { type: "body", parameters: [{ type: "text", text: code }] },
              {
                type: "button",
                sub_type: "url",
                index: "0",
                parameters: [{ type: "text", text: code }],
              },
            ],
          },
        }),
        signal: AbortSignal.timeout(15_000),
      },
    );
    const j = (await res.json().catch(() => ({}))) as {
      messages?: { id: string }[];
      error?: { message?: string };
    };
    if (!res.ok || !j.messages?.[0])
      throw new Error(`WhatsApp refused: ${j.error?.message ?? res.status}`);
    return { id: j.messages[0].id };
  }
}

/** Local development only: prints instead of sending. Refused on any non-local app URL. */
class ConsoleProvider implements MessageProvider {
  email = true;
  whatsapp = true;
  async sendEmail(m: EmailMessage) {
    console.info(`[dev-email] to=${m.to} subject="${m.subject}"`);
    return { id: `console-${Date.now()}` };
  }
  async sendWhatsAppOtp(to: string, code: string) {
    console.info(`[dev-otp] ${to} -> ${code}`);
    return { id: `console-${Date.now()}` };
  }
}

let override: MessageProvider | null | undefined;
export function setProviderForTests(p: MessageProvider | null | undefined) {
  override = p;
}

export function getProvider(): MessageProvider | null {
  if (override !== undefined) return override;
  const env = getServerEnv();
  if (env.NOTIFY_MODE === "console" && isLocal(env.NEXT_PUBLIC_APP_URL))
    return new ConsoleProvider();
  const live = new LiveProvider(env);
  return live.email || live.whatsapp ? live : null;
}
