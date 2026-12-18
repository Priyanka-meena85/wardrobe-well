"use client";

import { motion, useScroll, useSpring } from "motion/react";

/** Thin gold reading-progress line fixed to the top of the viewport. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="bg-gold fixed inset-x-0 top-0 z-[60] h-0.5 origin-left"
    />
  );
}
