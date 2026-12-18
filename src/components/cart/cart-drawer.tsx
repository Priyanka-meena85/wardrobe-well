"use client";

import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { useCartStore } from "@/stores/cart-store";
import { CartLines } from "./cart-lines";
import { CartSummary } from "./cart-summary";

/** Slides in after "Add to bag". Escape or the backdrop closes it. */
export function CartDrawer() {
  const { drawerOpen, setDrawer, cart } = useCartStore();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen, setDrawer]);

  return (
    <AnimatePresence>
      {drawerOpen ? (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawer(false)}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your bag"
            className="bg-ivory shadow-soft absolute inset-y-0 right-0 flex w-full max-w-md flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
          >
            <header className="border-line flex items-center justify-between border-b px-5 py-4">
              <h2 className="font-heading text-xl">Your bag ({cart?.itemCount ?? 0})</h2>
              <button
                type="button"
                aria-label="Close bag"
                onClick={() => setDrawer(false)}
                className="grid size-10 place-items-center"
              >
                <X className="size-5" />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto px-5">
              {cart && cart.lines.length > 0 ? (
                <CartLines compact />
              ) : (
                <p className="text-ink-muted py-10 text-center">
                  Your bag is empty.{" "}
                  <Link
                    href="/shop"
                    className="text-wine underline"
                    onClick={() => setDrawer(false)}
                  >
                    Browse the collection
                  </Link>
                </p>
              )}
            </div>
            {cart && cart.lines.length > 0 ? (
              <footer className="border-line border-t p-5">
                <CartSummary showCoupon={false} onNavigate={() => setDrawer(false)} />
                <Link
                  href="/cart"
                  onClick={() => setDrawer(false)}
                  className="text-wine mt-3 block text-center text-sm underline"
                >
                  View full bag
                </Link>
              </footer>
            ) : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
