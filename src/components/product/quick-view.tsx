"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ButtonLink } from "@/components/ui/button";
import { CloudImage } from "@/components/ui/cloud-image";
import { localProductFallback } from "@/lib/media/cloudinary-url";
import { formatINR } from "@/lib/money";

type Detail = {
  name: string;
  shortDescription?: string;
  media: { publicId: string; alt: string }[];
  variants: { selling: number; mrp: number; size: string; color: string }[];
};

/** Preview without leaving the grid. Loads from the public product API on demand. */
export function QuickView({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open || data) return;
    let cancelled = false;
    fetch(`/api/v1/products/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((b) => !cancelled && setData(b.data))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [open, data, slug]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const from = data ? Math.min(...data.variants.map((v) => v.selling)) : 0;
  const sizes = data ? [...new Set(data.variants.map((v) => v.size))] : [];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Quick view ${name}`}
        className="bg-surface/95 text-wine shadow-soft absolute inset-x-3 bottom-[5.5rem] hidden translate-y-2 rounded-md py-2 text-sm opacity-0 backdrop-blur transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 md:block"
      >
        Quick view
      </button>
      {mounted
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center p-4"
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Quick view: ${name}`}
                >
                  <motion.button
                    type="button"
                    aria-label="Close quick view"
                    className="bg-wine-deep/60 absolute inset-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setOpen(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 24, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 24, scale: 0.97 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="bg-ivory shadow-soft relative grid max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg sm:grid-cols-2"
                  >
                    <button
                      ref={closeRef}
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Close"
                      className="bg-surface hover:bg-ivory-dark absolute top-3 right-3 z-10 inline-flex size-9 items-center justify-center rounded-full"
                    >
                      <X className="size-4" />
                    </button>
                    <div className="bg-ivory-dark relative aspect-[3/4]">
                      {data ? (
                        <CloudImage
                          src={data.media[0]?.publicId ?? localProductFallback(slug)}
                          alt={data.media[0]?.alt || name}
                          fill
                          sizes="(min-width: 640px) 380px, 100vw"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="space-y-3 p-6">
                      <h2 className="font-display text-wine text-3xl">{name}</h2>
                      {error ? (
                        <p className="text-danger text-sm">
                          Could not load this product.
                        </p>
                      ) : null}
                      {data ? (
                        <>
                          <p className="text-lg">From {formatINR(from)}</p>
                          {data.shortDescription ? (
                            <p className="text-ink-muted text-sm">
                              {data.shortDescription}
                            </p>
                          ) : null}
                          <p className="text-ink-muted text-sm">
                            Sizes: {sizes.join(", ")}
                          </p>
                          <ButtonLink href={`/products/${slug}`} className="mt-2 w-full">
                            View full details
                          </ButtonLink>
                        </>
                      ) : !error ? (
                        <p className="text-ink-muted text-sm">Loading…</p>
                      ) : null}
                      <Link href={`/products/${slug}`} className="sr-only">
                        Open product page
                      </Link>
                    </div>
                  </motion.div>
                </div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
