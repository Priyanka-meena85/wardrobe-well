"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  analyticsEnabled,
  getConsent,
  loadAnalytics,
  setConsent,
} from "@/lib/analytics/analytics";

/** Shown only when analytics is configured. "Decline" is as easy as "Accept" and is remembered. */
export function ConsentBanner() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!analyticsEnabled()) return;
    // Read from localStorage once on mount; it is not available during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (getConsent() === null) setOpen(true);
    else loadAnalytics();
  }, []);
  if (!open) return null;
  const choose = (v: "granted" | "denied") => {
    setConsent(v);
    setOpen(false);
    if (v === "granted") loadAnalytics();
  };
  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="border-line bg-surface fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-lg border p-4 shadow-lg"
    >
      <p className="text-sm">
        We use analytics cookies to see which pages help and which do not. They are off
        unless you accept.{" "}
        <Link href="/pages/cookie-policy" className="underline underline-offset-2">
          Cookie Policy
        </Link>
      </p>
      <div className="mt-3 flex gap-3">
        <Button size="sm" onClick={() => choose("granted")}>
          Accept
        </Button>
        <Button size="sm" variant="outline" onClick={() => choose("denied")}>
          Decline
        </Button>
      </div>
    </div>
  );
}
