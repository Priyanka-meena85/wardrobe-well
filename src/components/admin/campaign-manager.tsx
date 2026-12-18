"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type Row = {
  id: string;
  name: string;
  subject: string;
  status: string;
  recipientCount: number;
};

export function CampaignManager({
  campaigns,
  subscribers,
}: {
  campaigns: Row[];
  subscribers: number;
}) {
  const router = useRouter();
  const [f, setF] = useState({
    name: "",
    subject: "",
    body: "",
    ctaLabel: "",
    ctaUrl: "",
  });
  const [busy, setBusy] = useState(false);
  async function go(fn: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await fn();
      toast.success(done);
      router.refresh();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-10">
      <p className="text-ink-muted text-sm">
        {subscribers} subscribed address(es). Campaigns go only to people who opted in,
        each with an unsubscribe link.
      </p>
      <form
        className="border-line bg-surface grid gap-4 rounded-lg border p-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void go(
            () =>
              apiFetch("/api/v1/admin/campaigns", {
                method: "POST",
                json: {
                  name: f.name,
                  subject: f.subject,
                  body: f.body,
                  ctaLabel: f.ctaLabel || undefined,
                  ctaUrl: f.ctaUrl || undefined,
                },
              }),
            "Draft saved",
          ).then(
            (ok) =>
              ok && setF({ name: "", subject: "", body: "", ctaLabel: "", ctaUrl: "" }),
          );
        }}
      >
        <h2 className="font-heading text-xl sm:col-span-2">New campaign</h2>
        <Field id="c-name" label="Internal name">
          <Input
            id="c-name"
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            required
          />
        </Field>
        <Field id="c-sub" label="Email subject">
          <Input
            id="c-sub"
            value={f.subject}
            onChange={(e) => setF({ ...f, subject: e.target.value })}
            required
          />
        </Field>
        <div className="sm:col-span-2">
          <label htmlFor="c-body" className="mb-1.5 block text-sm font-medium">
            Message (plain text; a blank line starts a new paragraph)
          </label>
          <textarea
            id="c-body"
            rows={6}
            required
            minLength={10}
            value={f.body}
            onChange={(e) => setF({ ...f, body: e.target.value })}
            className="border-line bg-surface w-full rounded-md border p-3 text-sm"
          />
        </div>
        <Field id="c-cta" label="Button label (optional)">
          <Input
            id="c-cta"
            value={f.ctaLabel}
            onChange={(e) => setF({ ...f, ctaLabel: e.target.value })}
          />
        </Field>
        <Field id="c-url" label="Button link (https)">
          <Input
            id="c-url"
            type="url"
            value={f.ctaUrl}
            onChange={(e) => setF({ ...f, ctaUrl: e.target.value })}
          />
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={busy}>
            Save draft
          </Button>
        </div>
      </form>

      <ul className="divide-line border-line bg-surface divide-y rounded-lg border">
        {campaigns.map((c) => (
          <li
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div>
              <p className="font-medium">{c.name}</p>
              <p className="text-ink-muted text-sm">
                {c.subject}
                {c.status === "SENT" ? ` · queued for ${c.recipientCount}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge tone={c.status === "SENT" ? "success" : "neutral"}>
                {c.status.toLowerCase()}
              </Badge>
              {c.status === "DRAFT" ? (
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        `Send "${c.subject}" to all ${subscribers} subscriber(s)? This cannot be undone.`,
                      )
                    )
                      void go(
                        () =>
                          apiFetch(`/api/v1/admin/campaigns/${c.id}/send`, {
                            method: "POST",
                          }),
                        "Campaign queued",
                      );
                  }}
                >
                  Send
                </Button>
              ) : null}
            </div>
          </li>
        ))}
        {campaigns.length === 0 ? (
          <li className="text-ink-muted p-8 text-center">No campaigns yet.</li>
        ) : null}
      </ul>
    </div>
  );
}

export function OutboxActions() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function go(retry: boolean) {
    setBusy(true);
    try {
      await apiFetch("/api/v1/admin/notifications", {
        method: "POST",
        json: { retryFailed: retry },
      });
      toast.success("Done");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex gap-3">
      <Button size="sm" disabled={busy} onClick={() => go(false)}>
        Send what is due now
      </Button>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => go(true)}>
        Retry failed
      </Button>
    </div>
  );
}
