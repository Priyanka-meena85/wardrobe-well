"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type TicketRow = {
  id: string;
  customerEmail: string;
  orderNumber?: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  staffReply?: string;
};

export function SupportTicketsManager({
  tickets,
  canWrite,
}: {
  tickets: TicketRow[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  async function update(id: string, status: "IN_PROGRESS" | "RESOLVED") {
    setBusy(id);
    try {
      await apiFetch(`/api/v1/admin/support/${id}`, {
        method: "PATCH",
        json: { status, staffReply: replies[id] || undefined },
      });
      toast.success("Support ticket updated");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update ticket");
    } finally {
      setBusy(null);
    }
  }

  return (
    <ul className="space-y-3">
      {tickets.map((t) => (
        <li
          key={t.id}
          className="border-line bg-surface space-y-2 rounded-lg border p-4 text-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium">{t.subject}</p>
              <p className="text-ink-muted text-xs">
                {t.customerEmail}
                {t.orderNumber ? ` · Order ${t.orderNumber}` : ""}
              </p>
            </div>
            <Badge>{t.status.replaceAll("_", " ")}</Badge>
          </div>
          <p className="text-ink-muted text-xs">{t.message}</p>
          {t.staffReply ? (
            <p className="bg-wine-50 rounded p-2 text-xs">Reply: {t.staffReply}</p>
          ) : null}
          {canWrite && t.status !== "RESOLVED" ? (
            <div className="flex flex-wrap gap-2 pt-1">
              <Input
                value={replies[t.id] ?? ""}
                onChange={(e) => setReplies({ ...replies, [t.id]: e.target.value })}
                placeholder="Write a reply to the customer…"
                className="h-9 max-w-md text-xs"
              />
              <Button
                size="sm"
                variant="outline"
                disabled={busy === t.id}
                onClick={() => update(t.id, "IN_PROGRESS")}
              >
                Mark in progress
              </Button>
              <Button
                size="sm"
                disabled={busy === t.id}
                onClick={() => update(t.id, "RESOLVED")}
              >
                Resolve
              </Button>
            </div>
          ) : null}
        </li>
      ))}
      {tickets.length === 0 ? (
        <li className="border-line bg-surface text-ink-muted rounded-lg border p-6 text-center text-sm">
          No customer support tickets yet.
        </li>
      ) : null}
    </ul>
  );
}
