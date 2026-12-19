"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { label: "Overview", href: "/account" },
  { label: "Orders", href: "/account/orders" },
  { label: "Addresses", href: "/account/addresses" },
  { label: "Sign-in security", href: "/account/security" },
  { label: "Support", href: "/account/support" },
  { label: "Wishlist", href: "/wishlist" },
];

/** Persistent tab nav shown on every /account/* page, so a visitor on "Orders" or
 * "Addresses" can reach the other sections without using the browser back button. */
export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Account"
      className="border-line mb-8 flex flex-wrap gap-2 border-b pb-6"
    >
      {items.map(({ label, href }) => {
        const active = href === "/account" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition-colors",
              active
                ? "border-wine bg-wine text-ivory"
                : "border-line text-ink hover:border-wine hover:text-wine",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
