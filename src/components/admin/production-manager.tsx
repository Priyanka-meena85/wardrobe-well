"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import {
  PRODUCTION_TRANSITIONS,
  type ProductionStatus,
} from "@/modules/inventory/constants";
import { toast } from "@/stores/toast-store";

type ProductionRow = {
  id: string;
  sku: string;
  productName: string;
  quantity: number;
  status: ProductionStatus;
  dueDate?: string;
  referenceId?: string;
  customisation?: Record<string, string | undefined>;
};

export function ProductionManager({
  orders,
  canWrite,
}: {
  orders: ProductionRow[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function move(id: string, to: ProductionStatus) {
    setBusy(id);
    try {
      await apiFetch(`/api/v1/admin/production-orders/${id}/status`, {
        method: "POST",
        json: { status: to },
      });
      toast.success(`Production moved to ${to.replaceAll("_", " ").toLowerCase()}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update status");
    } finally {
      setBusy(null);
    }
  }

  return (
    <ul className="space-y-4">
      {orders.map((o) => {
        const next = PRODUCTION_TRANSITIONS[o.status] ?? [];
        const customEntries = o.customisation
          ? Object.entries(o.customisation).filter(([, v]) => v)
          : [];
        return (
          <li
            key={o.id}
            className="border-line bg-surface space-y-3 rounded-lg border p-5 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium">
                  {o.productName}{" "}
                  <span className="text-ink-muted font-mono text-xs">({o.sku})</span>
                </p>
                <p className="text-ink-muted text-xs">
                  Qty {o.quantity}
                  {o.referenceId ? ` · Ref ${o.referenceId}` : ""}
                  {o.dueDate
                    ? ` · Due ${new Date(o.dueDate).toLocaleDateString("en-IN")}`
                    : ""}
                </p>
              </div>
              <Badge tone={o.status === "COMPLETED" ? "success" : "neutral"}>
                {o.status.replaceAll("_", " ")}
              </Badge>
            </div>
            {customEntries.length > 0 ? (
              <p className="bg-gold-light/25 rounded px-3 py-2 text-xs">
                <strong>Measurements / customisation:</strong>{" "}
                {customEntries.map(([k, v]) => `${k}: ${v}`).join(" · ")}
              </p>
            ) : null}
            {canWrite && next.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {next.map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant={s === "CANCELLED" ? "outline" : "primary"}
                    disabled={busy === o.id}
                    onClick={() => move(o.id, s)}
                  >
                    Mark {s.replaceAll("_", " ").toLowerCase()}
                  </Button>
                ))}
              </div>
            ) : null}
          </li>
        );
      })}
      {orders.length === 0 ? (
        <li className="border-line bg-surface text-ink-muted rounded-lg border p-8 text-center">
          No made-to-order stitching jobs yet.
        </li>
      ) : null}
    </ul>
  );
}
