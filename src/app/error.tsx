"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="font-display text-wine mt-3 text-5xl">We hit a snag</h1>
      <p className="text-ink-muted mt-3 max-w-md">
        An unexpected error occurred. Please try again; if it keeps happening, contact
        support.
      </p>
      {error.digest ? (
        <p className="text-ink-muted mt-2 text-xs">Reference: {error.digest}</p>
      ) : null}
      <Button className="mt-8" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
