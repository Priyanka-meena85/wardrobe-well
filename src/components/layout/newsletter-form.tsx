"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api/client";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-6 max-w-sm"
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
      <label htmlFor="nl-email" className="eyebrow !text-gold-light block">
        Be first to know
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="nl-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email"
          className="bg-ivory/10 placeholder:text-ivory/50 focus:ring-gold h-11 w-full rounded-md px-3 text-sm outline-none focus:ring-2"
        />
        <button
          disabled={busy}
          className="bg-gold text-wine-deep hover:bg-gold-light h-11 rounded-md px-4 text-sm font-medium disabled:opacity-60"
        >
          Join
        </button>
      </div>
      <p className="text-ivory/60 mt-2 text-xs">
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
