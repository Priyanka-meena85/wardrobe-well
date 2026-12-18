import { HeaderCartLink } from "@/components/cart/header-cart-link";
import { Heart, User } from "lucide-react";
import Link from "next/link";
import { mainNav, siteConfig } from "@/config/site";
import { AnnouncementBar } from "./announcement-bar";
import { SearchOverlay } from "./search-overlay";
import { MegaMenu } from "./mega-menu";
import { MobileNav } from "./mobile-nav";

const iconLink =
  "inline-flex size-11 items-center justify-center rounded-md text-ink hover:bg-ivory-dark hover:text-wine";

export function SiteHeader() {
  return (
    <header className="border-line bg-ivory/95 sticky top-0 z-40 border-b backdrop-blur">
      <AnnouncementBar messages={siteConfig.announcements} />
      <div className="container-page flex h-16 items-center gap-2">
        <MobileNav items={mainNav} />
        <Link
          href="/"
          className="mr-auto lg:mr-8"
          aria-label={`${siteConfig.name}, home`}
        >
          <span className="font-display text-wine text-xl font-semibold tracking-wider sm:text-2xl">
            HOUSE OF D&apos;SEEHRA
          </span>
        </Link>
        <nav aria-label="Primary" className="mr-auto hidden items-center gap-7 lg:flex">
          {mainNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-ink hover:text-wine text-sm tracking-wide"
            >
              {item.label}
            </Link>
          ))}
          <MegaMenu />
        </nav>
        <div className="flex items-center">
          <SearchOverlay className={iconLink} />
          <Link href="/account" aria-label="Account" className={iconLink}>
            <User className="size-5" />
          </Link>
          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className={`${iconLink} hidden sm:inline-flex`}
          >
            <Heart className="size-5" />
          </Link>
          <HeaderCartLink className={iconLink} />
        </div>
      </div>
    </header>
  );
}
