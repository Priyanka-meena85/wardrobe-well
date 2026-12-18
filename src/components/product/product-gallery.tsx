"use client";

import { AnimatePresence, motion } from "motion/react";
import { X, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CloudImage } from "@/components/ui/cloud-image";
import { cloudinaryUrl, localProductFallback } from "@/lib/media/cloudinary-url";
import { cn } from "@/lib/utils";

type Img = { publicId: string; alt: string };

/** Swipe on touch (native scroll-snap), thumbnails on desktop, click for a zoomable lightbox. */
export function ProductGallery({ images, name }: { images: Img[]; name: string }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const rail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
      if (e.key === "ArrowRight") setIndex((i) => Math.min(images.length - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [zoom, images.length]);

  if (images.length === 0) {
    return (
      <div
        aria-hidden
        className="from-wine-100 to-ivory-dark font-display text-wine/40 flex aspect-[3/4] items-center justify-center rounded-lg bg-gradient-to-br text-7xl"
      >
        ww
      </div>
    );
  }

  function onScroll() {
    const el = rail.current;
    if (!el) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  }
  function go(i: number) {
    setIndex(i);
    rail.current?.scrollTo({
      left: i * (rail.current.clientWidth ?? 0),
      behavior: "smooth",
    });
  }

  const current = images[index] ?? images[0]!;

  return (
    <div className="lg:grid lg:grid-cols-[5rem_1fr] lg:gap-4">
      <ul className="hidden flex-col gap-3 lg:flex" aria-label="Product images">
        {images.map((img, i) => (
          <li key={img.publicId}>
            <button
              type="button"
              onClick={() => go(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === index}
              className={cn(
                "relative block aspect-[3/4] w-full overflow-hidden rounded-md border-2",
                i === index
                  ? "border-wine"
                  : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <CloudImage
                src={img.publicId}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          </li>
        ))}
      </ul>

      <div className="relative">
        <div
          ref={rail}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto rounded-lg [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, i) => (
            <button
              key={img.publicId}
              type="button"
              onClick={() => setZoom(true)}
              aria-label={`Zoom image ${i + 1} of ${images.length}`}
              className="bg-ivory-dark relative aspect-[3/4] w-full shrink-0 cursor-zoom-in snap-center"
            >
              <CloudImage
                src={img.publicId}
                alt={img.alt || `${name}, view ${i + 1}`}
                fill
                priority={i === 0}
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="object-cover"
              />
            </button>
          ))}
        </div>
        <span
          aria-hidden
          className="bg-surface/90 text-wine shadow-soft pointer-events-none absolute top-3 right-3 rounded-full p-2"
        >
          <ZoomIn className="size-4" />
        </span>
        {images.length > 1 ? (
          <div className="mt-3 flex justify-center gap-2 lg:hidden" aria-hidden>
            {images.map((img, i) => (
              <span
                key={img.publicId}
                className={cn(
                  "size-2 rounded-full transition-colors",
                  i === index ? "bg-wine" : "bg-line",
                )}
              />
            ))}
          </div>
        ) : null}
      </div>

      <AnimatePresence>
        {zoom ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${name} image viewer`}
            className="bg-wine-deep/95 fixed inset-0 z-50 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              onClick={() => setZoom(false)}
              aria-label="Close viewer"
              className="bg-surface text-ink absolute top-4 right-4 z-10 inline-flex size-11 items-center justify-center rounded-full"
            >
              <X className="size-5" />
            </button>
            <div
              className={cn(
                "relative h-[90vh] w-[min(90vw,70vh*0.75)] overflow-hidden",
                zoomed ? "cursor-zoom-out" : "cursor-zoom-in",
              )}
              onClick={() => setZoomed((z) => !z)}
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setOrigin(
                  `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`,
                );
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- full-resolution zoom bypasses the optimiser */}
              <img
                src={
                  cloudinaryUrl(current.publicId, { width: 1800 }) ??
                  localProductFallback(current.publicId)
                }
                alt={current.alt || name}
                className="size-full object-contain transition-transform duration-300"
                style={{
                  transform: zoomed ? "scale(2.2)" : "scale(1)",
                  transformOrigin: origin,
                }}
              />
            </div>
            {images.length > 1 ? (
              <div className="absolute bottom-4 flex gap-2">
                {images.map((img, i) => (
                  <button
                    key={img.publicId}
                    type="button"
                    aria-label={`Image ${i + 1}`}
                    onClick={() => {
                      setIndex(i);
                      setZoomed(false);
                    }}
                    className={cn(
                      "size-2.5 rounded-full",
                      i === index ? "bg-gold" : "bg-ivory/40",
                    )}
                  />
                ))}
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
