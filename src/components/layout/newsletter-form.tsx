"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api/client";

export function NewsletterForm({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className={tone === "light" ? "mx-auto mt-6 max-w-md text-left" : "mt-6 max-w-sm"}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await apiFetch("/api/v1/newsletter", {
            method: "POST",
            json: { email, source: "footer" },
          });
          setMsg({ ok: true, text: "Thank you. You are subscribed." });
          setEmail("");
        } catch (err) {
          setMsg({
            ok: false,
            text: err instanceof Error ? err.message : "Could not subscribe",
          });
        } finally {
          setBusy(false);
        }
      }}
    >
      <label
        htmlFor={`nl-email-${tone}`}
        className={`eyebrow block ${tone === "dark" ? "!text-gold-light" : ""}`}
      >
        Be first to know
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id={`nl-email-${tone}`}
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email"
          className={`focus:ring-gold h-11 w-full rounded-md border px-3 text-sm outline-none focus:ring-2 ${
            tone === "light"
              ? "border-line bg-ivory text-ink placeholder:text-ink-muted"
              : "border-ivory/20 bg-ivory/10 text-ivory placeholder:text-ivory/50"
          }`}
        />
        <button
          disabled={busy}
          className={`h-11 rounded-md px-4 text-sm font-medium disabled:opacity-60 ${tone === "light" ? "bg-wine text-ivory hover:bg-wine-deep" : "bg-gold text-wine-deep hover:bg-gold-light"}`}
        >
          Join
        </button>
      </div>
      <p
        className={`mt-2 text-xs ${tone === "dark" ? "text-ivory/60" : "text-ink-muted"}`}
      >
        New arrivals and offers by email. Unsubscribe any time.
      </p>
      {msg ? (
        <p
          role="status"
          className={`mt-2 text-sm ${msg.ok ? "text-gold-light" : "text-red-200"}`}
        >
          {msg.text}
        </p>
      ) : null}
    </form>
  );
}
