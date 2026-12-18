"use client";

import { motion } from "motion/react";
import { Heart } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * UI state only for now; saving to the wishlist API arrives with the shopping
 * engine (Milestone 5). `onChange` is the hook for that.
 */
export function WishlistButton({
  className,
  label,
  onChange,
}: {
  className?: string;
  label: string;
  onChange?: (saved: boolean) => void;
}) {
  const [saved, setSaved] = useState(false);
  return (
    <motion.button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${label} from wishlist` : `Save ${label} to wishlist`}
      whileTap={{ scale: 0.85 }}
      onClick={() => {
        setSaved(!saved);
        onChange?.(!saved);
      }}
      className={cn(
        "bg-surface/90 text-wine shadow-soft hover:bg-surface inline-flex size-10 items-center justify-center rounded-full backdrop-blur",
        className,
      )}
    >
      <motion.span
        key={String(saved)}
        initial={{ scale: saved ? 0.4 : 1 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 12 }}
        className="inline-flex"
      >
        <Heart className="size-5" fill={saved ? "currentColor" : "none"} />
      </motion.span>
    </motion.button>
  );
}
