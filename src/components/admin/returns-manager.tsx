"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { formatINR } from "@/lib/money";
import { toast } from "@/stores/toast-store";

type ReturnRow = {
  id: string;
  orderNumber: string;
  status: string;
  requestType: string;
  exchangeSize?: string;
  refundAmount?: number;
  createdAt: string;
  items: { quantity: number; reason: string; comment?: string }[];
};

export function ReturnsManager({
  rows,
  canWrite,
}: {
  rows: ReturnRow[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  async function decide(
    id: string,
    action: "approve" | "reject" | "receive",
    restock = false,
  ) {
    setBusy(id);
    try {
      await apiFetch(`/api/v1/admin/returns/${id}`, {
        method: "POST",
        json: { action, note: notes[id] || undefined, restock },
      });
      toast.success(`Return ${action}d`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update return");
    } finally {
      setBusy(null);
    }
  }

  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <li
          key={r.id}
          className="border-line bg-surface space-y-3 rounded-lg border p-5 text-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Link
                href={`/admin/orders/${r.orderNumber}`}
                className="text-wine font-mono font-medium underline"
              >
                {r.orderNumber}
              </Link>
              <span className="text-ink-muted ml-2 text-xs">
                {r.requestType}
                {r.exchangeSize ? ` (Size: ${r.exchangeSize})` : ""} ·{" "}
                {new Date(r.createdAt).toLocaleDateString("en-IN")}
              </span>
            </div>
            <Badge>{r.status}</Badge>
          </div>
          <ul className="text-ink-muted space-y-1 text-xs">
            {r.items.map((i, idx) => (
              <li key={idx}>
                Qty {i.quantity} · {i.reason}
                {i.comment ? ` — “${i.comment}”` : ""}
              </li>
            ))}
          </ul>
          {r.refundAmount !== undefined ? (
            <p className="text-xs font-medium">Refunded: {formatINR(r.refundAmount)}</p>
          ) : null}
          {canWrite && (r.status === "REQUESTED" || r.status === "APPROVED") ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Input
                value={notes[r.id] ?? ""}
                onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                placeholder="Staff note (required to reject)"
                className="h-9 max-w-xs text-xs"
              />
              {r.status === "REQUESTED" ? (
                <>
                  <Button
                    size="sm"
                    disabled={busy === r.id}
                    onClick={() => decide(r.id, "approve")}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy === r.id}
                    onClick={() => decide(r.id, "reject")}
                  >
                    Reject
                  </Button>
                </>
              ) : null}
              {r.status === "APPROVED" ? (
                <>
                  <Button
                    size="sm"
                    disabled={busy === r.id}
                    onClick={() => decide(r.id, "receive", true)}
                  >
                    Mark received &amp; restock
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy === r.id}
                    onClick={() => decide(r.id, "receive", false)}
                  >
                    Mark received (damaged)
                  </Button>
                </>
              ) : null}
            </div>
          ) : null}
        </li>
      ))}
      {rows.length === 0 ? (
        <li className="border-line bg-surface text-ink-muted rounded-lg border p-8 text-center">
          No return or exchange requests yet.
        </li>
      ) : null}
    </ul>
  );
}
