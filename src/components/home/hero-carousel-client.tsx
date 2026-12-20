"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { WordReveal } from "@/components/animations/reveal";
import { CloudImage } from "@/components/ui/cloud-image";
import { ButtonLink } from "@/components/ui/button";
import type { HeroSlide } from "@/modules/cms/types";

const ease = [0.22, 1, 0.36, 1] as const;

export function HeroCarouselClient({ slides }: { slides: HeroSlide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 6500);
    return () => clearInterval(t);
  }, [paused, slides.length]);
  const slide = slides[i] ?? slides[0]!;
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
            key={slide.id}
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
              <CloudImage
                src={slide.imagePublicId}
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
            {slide.eyebrow ? <p className="eyebrow !text-gold-light">{slide.eyebrow}</p> : null}
            <h1 className="font-display mt-4 text-5xl leading-[1.02] font-medium sm:text-6xl lg:text-7xl">
              <WordReveal key={slide.id} text={slide.title} delay={0.1} />
            </h1>
            {slide.subtitle ? (
              <motion.p
                key={`${slide.id}-subtitle`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3, ease }}
                className="text-ivory/85 mt-5 max-w-md text-base leading-relaxed sm:text-lg"
              >
                {slide.subtitle}
              </motion.p>
            ) : null}
            {slide.primaryCta || slide.secondaryCta ? (
              <motion.div
                key={`${slide.id}-cta`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.45, ease }}
                className="mt-8 flex flex-wrap gap-3"
              >
                {slide.primaryCta ? (
                  <ButtonLink href={slide.primaryCta.href} variant="gold" size="lg">
                    {slide.primaryCta.label}
                  </ButtonLink>
                ) : null}
                {slide.secondaryCta ? (
                  <ButtonLink
                    href={slide.secondaryCta.href}
                    variant="outline"
                    size="lg"
                    className="border-ivory text-ivory bg-wine-deep/20 backdrop-blur-[2px] hover:bg-ivory hover:text-wine"
                  >
                    {slide.secondaryCta.label}
                  </ButtonLink>
                ) : null}
              </motion.div>
            ) : null}
          </div>
        </div>
        {slides.length > 1 ? (
          <div
            className="absolute inset-x-0 bottom-5 flex justify-center gap-2"
            role="tablist"
            aria-label="Choose slide"
          >
            {slides.map((s, n) => (
              <button
                key={s.id}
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
        ) : null}
      </div>
    </section>
  );
}
