"use client";

import { Phone, MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";

/**
 * Mobile-only thumb-zone bar: Call + WhatsApp, always one tap away.
 * Hidden on /checkout so it never competes with the payment button.
 */
export function MobileStickyCta() {
  const pathname = usePathname();
  const whatsappDigits = siteConfig.whatsappNumber.replace(/\D/g, "");
  if (!whatsappDigits || pathname?.startsWith("/checkout")) return null;

  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    "Hi, I want to enquire",
  )}`;
  const telHref = `tel:+${siteConfig.supportPhone.replace(/\D/g, "")}`;

  return (
    <div
      className="bg-surface border-line fixed inset-x-0 bottom-0 z-40 flex border-t shadow-[0_-4px_16px_rgba(0,0,0,0.08)] sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <a
        href={telHref}
        className="text-wine flex min-h-14 flex-1 items-center justify-center gap-2 text-sm font-semibold"
      >
        <Phone className="size-5" aria-hidden />
        Call Now
      </a>
      <div className="bg-line w-px" aria-hidden />
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-wine text-ivory flex min-h-14 flex-1 items-center justify-center gap-2 text-sm font-semibold"
      >
        <MessageCircle className="size-5" aria-hidden />
        WhatsApp
      </a>
    </div>
  );
}
