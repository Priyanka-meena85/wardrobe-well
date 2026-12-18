import { cacheLife } from "next/cache";
import Link from "next/link";
import { footerNav, siteConfig } from "@/config/site";
import { NewsletterForm } from "./newsletter-form";

async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function SiteFooter() {
  return (
    <footer className="bg-wine-deep text-ivory mt-24">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <p className="font-display text-3xl">wardrobe well</p>
          <p className="font-display text-gold-light mt-1 text-lg italic">
            {siteConfig.tagline}
          </p>
          <p className="text-ivory/75 mt-4 max-w-xs text-sm leading-relaxed">
            Heritage craft, reimagined for today. Designed and made in India.
          </p>
          <NewsletterForm />
        </div>
        {footerNav.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="eyebrow !text-gold-light">{group.title}</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-ivory/80 hover:text-gold-light">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-ivory/15 border-t">
        <div className="container-page text-ivory/60 flex flex-col gap-2 py-5 text-xs sm:flex-row sm:justify-between">
          <p>
            © <CopyrightYear /> {siteConfig.name}. All rights reserved.
          </p>
          <p>
            Questions?{" "}
            <a
              className="hover:text-gold-light underline"
              href={`mailto:${siteConfig.supportEmail}`}
            >
              {siteConfig.supportEmail}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
