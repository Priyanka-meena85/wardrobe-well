import { HeaderCartLink } from "@/components/cart/header-cart-link";
import { Heart, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { mainNav, shopCategories, siteConfig } from "@/config/site";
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
      <div className="container-header flex h-16 items-center gap-3">
        <MobileNav items={shopCategories} />
        <Link
          href="/"
          className="mr-auto flex shrink-0 items-center gap-2 xl:mr-6"
          aria-label={`${siteConfig.name}, home`}
        >
          <Image
            src="/images/brand/mark-navy.png"
            alt=""
            width={36}
            height={36}
            className="h-8 w-8 shrink-0 sm:h-9 sm:w-9"
            priority
          />
          <span className="font-display text-wine hidden text-lg font-semibold tracking-wider whitespace-nowrap sm:inline sm:text-xl xl:text-2xl">
            HOUSE OF D&apos;SEEHRA
          </span>
        </Link>
        <nav
          aria-label="Primary"
          className="mr-auto hidden shrink-0 items-center gap-4 2xl:gap-6 xl:flex"
        >
          {mainNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-ink hover:text-wine text-sm tracking-wide whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
          <MegaMenu />
        </nav>
        <div className="flex shrink-0 items-center">
          <SearchOverlay className={iconLink} />
          <Link href="/account" aria-label="Account" className={iconLink}>
            <User className="size-5" />
          </Link>
          <span className="hidden sm:inline-flex">
            <Link href="/wishlist" aria-label="Wishlist" className={iconLink}>
              <Heart className="size-5" />
            </Link>
          </span>
          <HeaderCartLink className={iconLink} />
        </div>
      </div>
    </header>
  );
}
