import { Heart, Search, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import { mainNav, siteConfig } from "@/config/site";
import { MegaMenu } from "./mega-menu";
import { MobileNav } from "./mobile-nav";

const iconLink =
  "inline-flex size-11 items-center justify-center rounded-md text-ink hover:bg-ivory-dark hover:text-wine";

export function SiteHeader() {
  return (
    <header className="border-line bg-ivory/95 sticky top-0 z-40 border-b backdrop-blur">
      <div className="bg-wine-deep text-ivory px-4 py-2 text-center text-xs tracking-wider">
        {siteConfig.announcement}
      </div>
      <div className="container-page flex h-16 items-center gap-2">
        <MobileNav items={mainNav} />
        <Link
          href="/"
          className="mr-auto lg:mr-8"
          aria-label={`${siteConfig.name}, home`}
        >
          <span className="font-display text-wine text-2xl font-semibold tracking-wide sm:text-3xl">
            wardrobe well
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
          <Link href="/shop" aria-label="Search" className={iconLink}>
            <Search className="size-5" />
          </Link>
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
          <Link href="/cart" aria-label="Shopping bag" className={iconLink}>
            <ShoppingBag className="size-5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
