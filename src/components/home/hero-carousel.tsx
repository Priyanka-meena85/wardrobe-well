"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { WordReveal } from "@/components/animations/reveal";
import { ButtonLink } from "@/components/ui/button";

const SLIDES = [
  {
    src: "/images/site/hero-1.jpg",
    eyebrow: "The Festive Edit",
    alt: "Model wearing an embroidered bridal lehenga in a heritage palace courtyard",
  },
  {
    src: "/images/site/hero-2.jpg",
    eyebrow: "Everyday Elegance",
    alt: "Woman smiling in a pink embroidered kurti framed by bougainvillea",
  },
  {
    src: "/images/site/hero-3.jpg",
    eyebrow: "After Dark",
    alt: "Traditional Indian bride in rich crimson and gold zari in a historic setting",
  },
];
const ease = [0.22, 1, 0.36, 1] as const;

export function HeroCarousel() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setI((n) => (n + 1) % SLIDES.length), 6500);
    return () => clearInterval(t);
  }, [paused]);
  const slide = SLIDES[i]!;
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured campaigns"
      className="bg-wine-deep text-ivory relative isolate overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative h-[34rem] sm:h-[38rem] lg:h-[44rem]">
        <AnimatePresence initial={false}>
          <motion.div
            key={slide.src}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
          >
            <motion.div
              className="absolute inset-0"
              initial={{ scale: 1.06 }}
              animate={{ scale: 1 }}
              transition={{ duration: 7, ease: "linear" }}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                priority={i === 0}
                sizes="100vw"
                className="object-cover object-[72%_center] sm:object-center"
              />
            </motion.div>
          </motion.div>
        </AnimatePresence>
        <div
          aria-hidden
          className="from-wine-deep/90 via-wine-deep/55 sm:via-wine-deep/35 absolute inset-0 bg-gradient-to-r to-transparent"
        />
        <div className="container-page relative flex h-full items-center">
          <div className="max-w-xl">
            <p className="eyebrow !text-gold-light">{slide.eyebrow}</p>
            <h1 className="font-display mt-4 text-5xl leading-[1.02] font-medium sm:text-6xl lg:text-7xl">
              <WordReveal text="Elegance Woven in Every Thread" delay={0.1} />
            </h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease }}
              className="text-ivory/85 mt-5 max-w-md text-base leading-relaxed sm:text-lg"
            >
              Discover timeless Indian craftsmanship and contemporary ethnic elegance.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.45, ease }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <ButtonLink href="/shop" variant="gold" size="lg">
                Explore Collection
              </ButtonLink>
              <ButtonLink
                href="/shop?flag=new&sort=newest"
                variant="outline"
                size="lg"
                className="border-ivory text-ivory bg-wine-deep/20 backdrop-blur-[2px] hover:bg-ivory hover:text-wine"
              >
                Shop New Arrivals
              </ButtonLink>
            </motion.div>
          </div>
        </div>
        <div
          className="absolute inset-x-0 bottom-5 flex justify-center gap-2"
          role="tablist"
          aria-label="Choose slide"
        >
          {SLIDES.map((s, n) => (
            <button
              key={s.src}
              role="tab"
              aria-selected={n === i}
              aria-label={`Slide ${n + 1}`}
              onClick={() => setI(n)}
              className="flex size-8 items-center justify-center"
            >
              <span
                className={`h-1 rounded-full transition-all ${n === i ? "bg-gold w-8" : "bg-ivory/50 w-4"}`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
