"use client";

import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { NavItem } from "@/config/site";

export function MobileNav({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <div className="xl:hidden">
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

      {mounted
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <div
                  id="mobile-menu"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Menu"
                  className="fixed inset-0 z-50 flex"
                >
                  <motion.button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setOpen(false)}
                    className="bg-wine-deep/55 absolute inset-0 backdrop-blur-[2px]"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  />
                  <motion.aside
                    className="bg-ivory border-line shadow-soft relative z-10 flex h-dvh w-[85%] max-w-sm flex-col overflow-y-auto border-r px-5 py-4"
                    initial={{ x: "-100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "-100%" }}
                    transition={{ type: "tween", duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="border-line flex shrink-0 items-center justify-between border-b pb-3">
                      <span className="font-display text-wine text-lg font-semibold tracking-wider">
                        HOUSE OF D&apos;SEEHRA
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label="Close menu"
                        className="text-ink hover:bg-ivory-dark inline-flex size-10 items-center justify-center rounded-md"
                      >
                        <X className="size-5" />
                      </button>
                    </div>
                    <nav aria-label="Mobile" className="mt-2 flex flex-1 flex-col">
                      {items.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className="border-line font-heading text-ink hover:text-wine flex min-h-11 items-center border-b py-2.5 text-base"
                        >
                          {item.label}
                        </Link>
                      ))}
                      <Link
                        href="/account"
                        onClick={() => setOpen(false)}
                        className="text-ink-muted hover:text-wine mt-auto flex min-h-11 items-center pt-3 text-sm tracking-wide"
                      >
                        My Account
                      </Link>
                    </nav>
                  </motion.aside>
                </div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </div>
  );
}
