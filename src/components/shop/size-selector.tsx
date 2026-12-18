"use client";

import { motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

export type SizeOption = { size: string; available: boolean };

/** Radio group; the selected border glides between sizes via a shared layout animation. */
export function SizeSelector({
  sizes,
  onChange,
}: {
  sizes: SizeOption[];
  onChange?: (size: string) => void;
}) {
  const group = useId();
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <fieldset>
      <legend className="text-ink mb-2 text-sm font-medium">Size</legend>
      <div className="flex flex-wrap gap-2">
        {sizes.map(({ size, available }) => {
          const active = selected === size;
          return (
            <label
              key={size}
              className={cn(
                "border-line has-[:focus-visible]:outline-gold-dark relative flex h-11 min-w-12 cursor-pointer items-center justify-center rounded-md border px-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
                active && "text-wine",
                !available && "text-ink-muted/50 cursor-not-allowed line-through",
              )}
            >
              <input
                type="radio"
                name={group}
                value={size}
                disabled={!available}
                checked={active}
                onChange={() => {
                  setSelected(size);
                  onChange?.(size);
                }}
                className="sr-only"
              />
              {active ? (
                <motion.span
                  layoutId={`${group}-ring`}
                  className="border-wine absolute inset-0 rounded-md border-2"
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              ) : null}
              <span className="relative">{size}</span>
              {!available ? <span className="sr-only"> (unavailable)</span> : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
