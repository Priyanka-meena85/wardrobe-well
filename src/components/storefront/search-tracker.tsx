"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/analytics";

/** Fires the GA4 "search" event once per distinct search term. */
export function SearchTracker({ term }: { term: string }) {
  useEffect(() => {
    track("search", { search_term: term });
  }, [term]);
  return null;
}
