"use client";

import { AnimatePresence, motion } from "motion/react";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import type { ProductListItem } from "@/modules/catalogue/types";

type Result = {
  source: "ai" | "basic";
  advice: string;
  picks: { product: ProductListItem; reason: string }[];
};

const IDEAS = [
  "A pastel kurta set for a daytime wedding",
  "Something light for office wear under ₹3,000",
  "Festive outfit for Diwali with gold work",
];

export function StylistChat() {
  const [message, setMessage] = useState("");
  const [budget, setBudget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function ask(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const b = Number(budget);
      const r = await apiFetch<Result>("/api/v1/stylist", {
        method: "POST",
        json: { message, ...(b >= 100 ? { budgetMax: Math.round(b) } : {}) },
      });
      setResult(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={ask}
        className="border-line bg-surface space-y-4 rounded-lg border p-5"
      >
        <Field id="st-msg" label="What are you looking for?">
          <textarea
            id="st-msg"
            rows={3}
            required
            minLength={3}
            maxLength={500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Occasion, colours, fabrics, how you like to feel…"
            className="border-line bg-surface w-full rounded-md border p-3 text-sm"
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          {IDEAS.map((i) => (
            <button
              type="button"
              key={i}
              onClick={() => setMessage(i)}
              className="border-line hover:border-wine rounded-full border px-3 py-1 text-xs"
            >
              {i}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-44">
            <Field id="st-budget" label="Budget up to (₹)">
              <Input
                id="st-budget"
                inputMode="numeric"
                value={budget}
                onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))}
                placeholder="Optional"
              />
            </Field>
          </div>
          <Button type="submit" disabled={busy || message.trim().length < 3}>
            <Sparkles className="mr-2 h-4 w-4" aria-hidden />{" "}
            {busy ? "Styling…" : "Style me"}
          </Button>
        </div>
        {error ? (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        ) : null}
      </form>

      <AnimatePresence mode="wait">
        {result ? (
          <motion.section
            key={result.advice}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            aria-live="polite"
            className="space-y-6"
          >
            <p className="font-display text-wine text-2xl leading-snug">
              {result.advice}
            </p>
            {result.source === "basic" ? (
              <p className="text-ink-muted text-xs">
                Picked by matching your words to our catalogue.
              </p>
            ) : (
              <p className="text-ink-muted text-xs">
                Suggestions by our AI stylist, from products available right now.
              </p>
            )}
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {result.picks.map((p, i) => (
                <motion.li
                  key={p.product.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                >
                  <ProductCard product={p.product} />
                  <p className="text-ink-muted mt-2 text-sm">{p.reason}</p>
                </motion.li>
              ))}
            </ul>
          </motion.section>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
