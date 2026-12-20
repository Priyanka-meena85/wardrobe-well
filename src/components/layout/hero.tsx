"use client";

import { motion } from "motion/react";
import { WordReveal } from "@/components/animations/reveal";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  return (
    <section className="from-wine-deep via-wine to-wine-deep text-ivory relative overflow-hidden bg-gradient-to-br">
      <div
        aria-hidden
        className="border-gold/30 absolute -top-24 -right-24 size-96 rounded-full border"
      />
      <div
        aria-hidden
        className="border-gold/20 absolute -top-8 -right-8 size-72 rounded-full border"
      />
      <div className="container-page relative grid min-h-[34rem] items-center py-20 lg:min-h-[40rem]">
        <div className="max-w-2xl">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="eyebrow !text-gold-light"
          >
            The Festive Edit
          </motion.p>
          <h1 className="font-display mt-4 text-6xl leading-[0.95] font-medium sm:text-7xl lg:text-8xl">
            <WordReveal text={siteConfig.tagline} delay={0.15} />
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25, ease }}
            className="text-ivory/80 mt-6 max-w-lg text-base leading-relaxed sm:text-lg"
          >
            Suit sets, co-ord sets and festive wear shaped by heritage craft, with the
            option to have your outfit made to your measurements.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4, ease }}
            className="mt-9 flex flex-wrap gap-3"
          >
            <ButtonLink href="/shop?sort=newest" variant="gold" size="lg">
              Shop new arrivals
            </ButtonLink>
            <ButtonLink
              href="/collections/made-to-measure"
              variant="outline"
              size="lg"
              className="border-ivory text-ivory hover:bg-ivory hover:text-wine"
            >
              Made to measure
            </ButtonLink>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
