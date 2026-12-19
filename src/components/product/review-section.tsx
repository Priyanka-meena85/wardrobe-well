"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { toast } from "@/stores/toast-store";

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span
      className={cn("text-gold-dark", className)}
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      {"★".repeat(Math.round(value))}
      <span className="text-line">{"★".repeat(5 - Math.round(value))}</span>
    </span>
  );
}

const FIT_OPTIONS = [
  { value: "SMALL", label: "Ran small" },
  { value: "TRUE", label: "True to size" },
  { value: "LARGE", label: "Ran large" },
] as const;

export function ReviewForm({ slug }: { slug: string }) {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [fit, setFit] = useState<(typeof FIT_OPTIONS)[number]["value"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return toast.error("Choose a star rating");
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/products/${encodeURIComponent(slug)}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          title: title || undefined,
          body,
          fit: fit ?? undefined,
        }),
      });
      const json = await res.json();
      if (res.status === 401) return setNeedsLogin(true);
      if (!res.ok)
        return toast.error(
          json?.error?.details?.[0]?.message ??
            json?.error?.message ??
            "Could not submit review",
        );
      setDone(true);
      toast.success(json.message);
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <p className="bg-success/10 text-success rounded-md p-4">
        Thank you. Your review will appear once approved.
      </p>
    );
  if (needsLogin)
    return (
      <p className="border-line rounded-md border p-4 text-sm">
        Please{" "}
        <Link
          href={`/login?next=${encodeURIComponent(`/products/${slug}`)}`}
          className="text-wine underline"
        >
          sign in
        </Link>{" "}
        to write a review.
      </p>
    );

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              aria-pressed={rating === n}
              onClick={() => setRating(n)}
              className={cn("text-3xl", n <= rating ? "text-gold-dark" : "text-line")}
            >
              ★
            </button>
          ))}
        </div>
      </fieldset>
      <Field id="review-title" label="Title (optional)">
        <Input
          id="review-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
        />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">How did it fit? (optional)</legend>
        <div className="flex flex-wrap gap-2">
          {FIT_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={fit === o.value}
              onClick={() => setFit((f) => (f === o.value ? null : o.value))}
              className={cn(
                "border-line h-9 rounded-md border px-3 text-sm",
                fit === o.value
                  ? "border-wine bg-wine-50 text-wine"
                  : "hover:border-wine/50",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>
      <Field id="review-body" label="Your review">
        <textarea
          id="review-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          minLength={10}
          maxLength={2000}
          required
          className="border-line bg-surface w-full rounded-md border p-3 text-sm"
        />
      </Field>
      <Button type="submit" disabled={busy}>
        {busy ? "Submitting…" : "Submit review"}
      </Button>
    </form>
  );
}
