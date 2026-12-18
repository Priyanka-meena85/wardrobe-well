"use client";

/**
 * GA4, loaded only after the visitor accepts analytics cookies, and only if NEXT_PUBLIC_GA_ID is set.
 * Until then `track` does nothing, so no data leaves the browser.
 */
const KEY = "ww_consent";
export type Consent = "granted" | "denied" | null;

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
export const analyticsEnabled = () => !!GA_ID;

export function getConsent(): Consent {
  try {
    const v = localStorage.getItem(KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}
export function setConsent(v: "granted" | "denied") {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* private mode: the choice just will not persist */
  }
  window.dispatchEvent(new Event("ww-consent"));
}

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

let loaded = false;
export function loadAnalytics() {
  if (loaded || !GA_ID || getConsent() !== "granted") return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, { anonymize_ip: true });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(s);
}

type Item = {
  item_id: string;
  item_name: string;
  price?: number;
  quantity?: number;
  item_variant?: string;
};
type Events = {
  view_item: { currency: "INR"; value: number; items: Item[] };
  add_to_cart: { currency: "INR"; value: number; items: Item[] };
  begin_checkout: { currency: "INR"; value: number };
  purchase: { currency: "INR"; transaction_id: string; value: number };
  search: { search_term: string };
  sign_up: { method: string };
};

/** Typed event helper. Never send names, emails, phones or addresses through here. */
export function track<E extends keyof Events>(name: E, params: Events[E]) {
  if (typeof window === "undefined" || getConsent() !== "granted" || !window.gtag) return;
  window.gtag("event", name, params);
}

/** Rupees for GA4 (we store paise). */
export const rupees = (paise: number) => Math.round(paise) / 100;
