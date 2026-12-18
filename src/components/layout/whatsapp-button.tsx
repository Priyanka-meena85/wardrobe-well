import { MessageCircle } from "lucide-react";
import { siteConfig } from "@/config/site";

export function WhatsAppButton() {
  const num = siteConfig.whatsappNumber.replace(/\D/g, "");
  if (!num) return null;
  const href = `https://wa.me/${num}?text=${encodeURIComponent(
    "Hello HOUSE OF D'SEEHRA, I would like styling or order assistance.",
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Shop or ask on WhatsApp"
      className="bg-wine text-ivory hover:bg-wine-deep shadow-soft fixed right-4 bottom-16 z-30 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-transform hover:-translate-y-0.5 sm:right-6"
    >
      <MessageCircle className="size-4" aria-hidden />
      <span className="hidden sm:inline">WhatsApp Concierge</span>
    </a>
  );
}
