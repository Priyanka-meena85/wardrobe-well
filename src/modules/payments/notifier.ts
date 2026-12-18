import "server-only";
import { getProvider } from "@/modules/notifications/providers";

export interface OtpNotifier {
  sendOtp(phone: string, code: string): Promise<void>;
}

let override: OtpNotifier | null | undefined;
export function setNotifierForTests(n: OtpNotifier | null | undefined) {
  override = n;
}

/**
 * Delivers COD confirmation codes over WhatsApp. When WhatsApp is not configured (or, locally,
 * the console provider is not switched on) this is null and cash on delivery stays switched off
 * rather than leaving customers waiting for a code that never comes.
 */
export function getOtpNotifier(): OtpNotifier | null {
  if (override !== undefined) return override;
  const provider = getProvider();
  if (!provider?.whatsapp) return null;
  return {
    async sendOtp(phone, code) {
      await provider.sendWhatsAppOtp(phone, code);
    },
  };
}

export const isCodAvailable = () => getOtpNotifier() !== null;
