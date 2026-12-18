import "server-only";
import { getServerEnv } from "@/config/env";

export interface OtpNotifier {
  sendOtp(phone: string, code: string): Promise<void>;
}

let override: OtpNotifier | null | undefined;
export function setNotifierForTests(n: OtpNotifier | null | undefined) {
  override = n;
}

const isLocal = (url: string) => {
  try {
    return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
  } catch {
    return false;
  }
};

/**
 * Delivers COD confirmation codes. The real WhatsApp/SMS sender arrives with Milestone 8.
 * Until one exists, cash on delivery is switched off rather than leaving customers waiting for a code.
 */
export function getOtpNotifier(): OtpNotifier | null {
  if (override !== undefined) return override;
  const env = getServerEnv();
  if (env.NOTIFY_MODE === "console" && isLocal(env.NEXT_PUBLIC_APP_URL)) {
    return {
      async sendOtp(phone, code) {
        console.info(`[dev-otp] ${phone} -> ${code}`);
      },
    };
  }
  return null;
}

export const isCodAvailable = () => getOtpNotifier() !== null;
