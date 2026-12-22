import { BackToTop } from "@/components/animations/back-to-top";
import { ScrollProgress } from "@/components/animations/scroll-progress";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { MobileStickyCta } from "@/components/layout/mobile-sticky-cta";

export default function StoreLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#main"
        className="focus:bg-wine focus:text-ivory sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <ScrollProgress />
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <div className="h-14 sm:hidden" aria-hidden />
      <WhatsAppButton />
      <BackToTop />
      <MobileStickyCta />
    </>
  );
}
