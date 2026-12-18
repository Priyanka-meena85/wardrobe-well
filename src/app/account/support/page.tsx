"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type Ticket = {
  id: string;
  orderNumber?: string;
  subject: string;
  message: string;
  status: string;
  staffReply?: string;
  createdAt: string;
};

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [orderNumber, setOrderNumber] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setTickets(await apiFetch<Ticket[]>("/api/v1/account/support"));
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    let live = true;
    apiFetch<Ticket[]>("/api/v1/account/support")
      .then((rows) => {
        if (live) setTickets(rows);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch("/api/v1/account/support", {
        method: "POST",
        json: {
          ...(orderNumber.trim() ? { orderNumber: orderNumber.trim() } : {}),
          subject,
          message,
        },
      });
      toast.success("Support ticket submitted");
      setOrderNumber("");
      setSubject("");
      setMessage("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit ticket");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <Link href="/account" className="text-wine text-sm underline">
          ← My account
        </Link>
        <h1 className="font-display text-wine mt-2 text-4xl">
          Client Care &amp; Support
        </h1>
        <p className="text-ink-muted mt-1 text-sm">
          Ask about sizing, custom stitching, shipping or an existing order.
        </p>
      </div>

      <form
        onSubmit={submit}
        className="border-line bg-surface space-y-4 rounded-lg border p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="sup-subject" label="Subject">
            <Input
              id="sup-subject"
              required
              minLength={3}
              maxLength={160}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Blouse measurement change"
            />
          </Field>
          <Field id="sup-order" label="Order number (optional)">
            <Input
              id="sup-order"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. WW100012"
            />
          </Field>
        </div>
        <Field id="sup-msg" label="How can we help?">
          <textarea
            id="sup-msg"
            rows={4}
            required
            minLength={10}
            maxLength={2000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="border-line bg-surface w-full rounded-md border p-3 text-sm"
          />
        </Field>
        <Button type="submit" disabled={busy}>
          {busy ? "Sending…" : "Submit ticket"}
        </Button>
      </form>

      <section className="space-y-3">
        <h2 className="font-heading text-xl">Your tickets</h2>
        {tickets.length === 0 ? (
          <p className="text-ink-muted text-sm">No support tickets yet.</p>
        ) : (
          <ul className="space-y-3">
            {tickets.map((t) => (
              <li
                key={t.id}
                className="border-line bg-surface space-y-2 rounded-lg border p-4 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{t.subject}</p>
                  <Badge>{t.status.replaceAll("_", " ").toLowerCase()}</Badge>
                </div>
                {t.orderNumber ? (
                  <p className="text-ink-muted font-mono text-xs">
                    Order: {t.orderNumber}
                  </p>
                ) : null}
                <p>{t.message}</p>
                {t.staffReply ? (
                  <p className="bg-wine-50 rounded p-3 text-xs">
                    <strong>Care reply:</strong> {t.staffReply}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
