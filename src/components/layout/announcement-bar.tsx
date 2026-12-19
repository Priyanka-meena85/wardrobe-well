"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

/** Rotates through the messages every 5 s; pauses on hover/focus so it can be read. */
export function AnnouncementBar({ messages }: { messages: readonly string[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || messages.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % messages.length), 5000);
    return () => clearInterval(t);
  }, [paused, messages.length]);
  return (
    <div
      className="bg-wine-deep text-ivory relative h-9 overflow-hidden px-4 text-center text-[11px] tracking-normal sm:text-xs sm:tracking-wider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-label="Announcements"
      aria-live="off"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={i}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35 }}
          className="absolute inset-x-2 top-1/2 -translate-y-1/2 truncate sm:inset-x-4"
        >
          {messages[i]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
