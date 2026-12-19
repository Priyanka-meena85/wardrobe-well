"use client";

import { AnimatePresence, motion } from "motion/react";
import { Bookmark, History, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api/client";
import type { ProductDetail, ProductListItem } from "@/modules/catalogue/types";
import { useCartStore } from "@/stores/cart-store";
import { toast } from "@/stores/toast-store";

type Result = {
  source: "ai" | "basic";
  advice: string;
  picks: { product: ProductListItem; reason: string }[];
};

type HistoryEntry = {
  id: string;
  prompt: string;
  budget?: string;
  at: string;
  result: Result;
};

const IDEAS = [
  "A pastel kurta set for a daytime wedding",
  "Something light for office wear under ₹3,000",
  "Festive outfit for Diwali with gold work",
  "Show me a burgundy wedding outfit under ₹5,000",
];

const HISTORY_KEY = "ww_stylist_history";
const SAVED_KEY = "ww_stylist_saved";

export function StylistChat() {
  const sp = useSearchParams();
  const initialQ = sp.get("q") ?? "";
  const [message, setMessage] = useState(initialQ);
  const [budget, setBudget] = useState("");
  const [busy, setBusy] = useState(false);
  const [addingSlug, setAddingSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const { add } = useCartStore();

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const h = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
        if (Array.isArray(h)) setHistory(h.slice(0, 8));
        const s = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
        if (Array.isArray(s)) setSavedIds(s);
      } catch {
        /* ignore */
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  async function ask(e?: React.FormEvent) {
    e?.preventDefault();
    if (message.trim().length < 3) return;
    setBusy(true);
    setError(null);
    try {
      const b = Number(budget);
      const r = await apiFetch<Result>("/api/v1/stylist", {
        method: "POST",
        json: { message, ...(b >= 100 ? { budgetMax: Math.round(b) } : {}) },
      });
      setResult(r);
      const entry: HistoryEntry = {
        id: `${Date.now()}`,
        prompt: message.trim(),
        budget: budget || undefined,
        at: new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        result: r,
      };
      const next = [entry, ...history].slice(0, 8);
      setHistory(next);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  function toggleSave(productId: string) {
    const next = savedIds.includes(productId)
      ? savedIds.filter((id) => id !== productId)
      : [productId, ...savedIds];
    setSavedIds(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    toast.success(
      savedIds.includes(productId)
        ? "Removed from saved looks"
        : "Saved to your styling picks",
    );
  }

  async function quickAdd(slug: string) {
    setAddingSlug(slug);
    try {
      const detail = await apiFetch<ProductDetail>(
        `/api/v1/products/${encodeURIComponent(slug)}`,
      );
      const v = detail.variants.find((x) => x.status === "ACTIVE") ?? detail.variants[0];
      if (!v) {
        toast.error("Choose a size on the product page");
        return;
      }
      await add(v.id, 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add to bag");
    } finally {
      setAddingSlug(null);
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

      {busy ? (
        <div aria-live="polite" aria-busy="true" className="space-y-6">
          <p className="sr-only">Styling your picks…</p>
          <Skeleton className="h-8 w-2/3" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="aspect-[3/4] w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <AnimatePresence mode="wait">
        {!busy && result ? (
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
                  className="flex flex-col"
                >
                  <ProductCard product={p.product} />
                  <p className="text-ink-muted mt-2 flex-1 text-sm">{p.reason}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      disabled={addingSlug === p.product.slug}
                      onClick={() => quickAdd(p.product.slug)}
                    >
                      <ShoppingBag className="mr-1.5 size-3.5" aria-hidden />
                      {addingSlug === p.product.slug ? "Adding…" : "Add to bag"}
                    </Button>
                    <button
                      type="button"
                      aria-label="Save recommendation"
                      aria-pressed={savedIds.includes(p.product.id)}
                      onClick={() => toggleSave(p.product.id)}
                      className={`inline-flex size-9 items-center justify-center rounded-md border ${
                        savedIds.includes(p.product.id)
                          ? "border-wine bg-wine text-ivory"
                          : "border-line text-ink-muted hover:border-wine"
                      }`}
                    >
                      <Bookmark className="size-4" />
                    </button>
                  </div>
                </motion.li>
              ))}
            </ul>
          </motion.section>
        ) : null}
      </AnimatePresence>

      {history.length > 0 ? (
        <section aria-labelledby="st-history" className="border-line border-t pt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="st-history" className="flex items-center gap-2 text-sm font-medium">
              <History className="text-wine size-4" aria-hidden />
              Recent styling conversations
            </h2>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem(HISTORY_KEY);
                setHistory([]);
              }}
              className="text-ink-muted hover:text-danger inline-flex items-center gap-1 text-xs"
            >
              <Trash2 className="size-3.5" aria-hidden />
              Clear history
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {history.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  setMessage(h.prompt);
                  setBudget(h.budget ?? "");
                  setResult(h.result);
                }}
                className="border-line bg-surface hover:border-wine rounded-md border px-3 py-2 text-left text-xs"
              >
                <span className="font-medium">{h.prompt}</span>
                <span className="text-ink-muted ml-2">{h.at}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
