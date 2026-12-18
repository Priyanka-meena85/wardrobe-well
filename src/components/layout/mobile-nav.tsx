"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { NavItem } from "@/config/site";

export function MobileNav({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="text-ink hover:bg-ivory-dark inline-flex size-11 items-center justify-center rounded-md"
      >
        <Menu className="size-5" />
      </button>

      {open ? (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-50 flex"
        >
          <div className="bg-ivory shadow-soft flex w-[85%] max-w-sm flex-col p-6">
            <div className="flex items-center justify-between">
              <span className="font-display text-wine text-xl font-semibold tracking-wider">
                HOUSE OF D&apos;SEEHRA
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="hover:bg-ivory-dark inline-flex size-11 items-center justify-center rounded-md"
              >
                <X className="size-5" />
              </button>
            </div>
            <nav aria-label="Mobile" className="mt-8 flex flex-col">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="border-line font-heading text-ink hover:text-wine border-b py-4 text-lg"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/account"
                onClick={() => setOpen(false)}
                className="text-ink-muted hover:text-wine py-4 text-sm tracking-wide"
              >
                My Account
              </Link>
            </nav>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="bg-wine-deep/50 flex-1"
          />
        </div>
      ) : null}
    </div>
  );
}
