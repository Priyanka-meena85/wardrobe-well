import { CreditCard, ShieldCheck, Truck } from "lucide-react";
import { cacheLife } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { footerNav, siteConfig, socialLinks } from "@/config/site";
import { NewsletterForm } from "./newsletter-form";

const trustPoints = [
  { icon: Truck, text: "Free delivery across India above ₹2,999" },
  { icon: ShieldCheck, text: "Secure payments via Razorpay" },
  { icon: CreditCard, text: "UPI, cards, netbanking and cash on delivery" },
];

async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function SiteFooter() {
  return (
    <footer className="bg-wine-deep text-ivory mt-24">
      <div className="border-ivory/15 border-b">
        <div className="container-page grid gap-4 py-6 text-sm sm:grid-cols-3">
          {trustPoints.map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <Icon className="text-gold-light size-5 shrink-0" aria-hidden />
              <span className="text-ivory/85">{text}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Image
            src="/images/brand/mark-gold.png"
            alt=""
            width={48}
            height={48}
            className="h-11 w-11"
          />
          <p className="font-display mt-3 text-3xl tracking-wide">HOUSE OF D&apos;SEEHRA</p>
          <p className="font-display text-gold-light mt-1 text-lg italic">
            {siteConfig.tagline}
          </p>
          <p className="text-ivory/75 mt-4 max-w-xs text-sm leading-relaxed">
            About HOUSE OF D&apos;SEEHRA: an Indian women’s ethnic fashion house built on
            heritage weaves, honest craft and considered fits. Designed and made in India.
          </p>
          <NewsletterForm />
          {socialLinks.length > 0 ? (
            <ul className="mt-6 flex gap-4 text-sm" aria-label="Social media">
              {socialLinks.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    rel="noopener noreferrer"
                    target="_blank"
                    className="text-ivory/80 hover:text-gold-light underline-offset-4 hover:underline"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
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
