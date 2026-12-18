"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

export type SupplierOrder = {
  id: string;
  poNumber: string;
  status: string;
  deliverTo: string;
  notes?: string;
  dispatch: { carrier?: string; awb?: string } | null;
  lines: { sku: string; quantity: number; received: number }[];
};

export function DispatchForm({ order }: { order: SupplierOrder }) {
  const router = useRouter();
  const [f, setF] = useState({ carrier: "", awb: "" });
  const [busy, setBusy] = useState(false);
  if (order.dispatch) {
    return (
      <p className="text-sm">
        Dispatched with {order.dispatch.carrier}, AWB {order.dispatch.awb}.
      </p>
    );
  }
  if (order.status !== "SENT") return null;
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await apiFetch(`/api/v1/supplier/orders/${order.id}/dispatch`, {
            method: "POST",
            json: f,
          });
          toast.success("Marked as dispatched");
          router.refresh();
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not save");
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field id={`c-${order.id}`} label="Courier">
        <Input
          id={`c-${order.id}`}
          value={f.carrier}
          onChange={(e) => setF({ ...f, carrier: e.target.value })}
          required
        />
      </Field>
      <Field id={`a-${order.id}`} label="AWB number">
        <Input
          id={`a-${order.id}`}
          value={f.awb}
          onChange={(e) => setF({ ...f, awb: e.target.value })}
          required
        />
      </Field>
      <Button type="submit" size="sm" disabled={busy}>
        Mark dispatched
      </Button>
    </form>
  );
}

/** One line per SKU: "SKU, quantity". Only SKUs assigned to this supplier are accepted by the server. */
export function StockUpload() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const items = text
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => {
            const [sku, q] = l.split(/[,\t ]+/);
            return { sku, quantity: Number(q) };
          });
        if (
          items.some((i) => !i.sku || !Number.isInteger(i.quantity) || i.quantity < 0)
        ) {
          setReport("Each line must be: SKU, whole-number quantity");
          return;
        }
        setBusy(true);
        try {
          const r = await apiFetch<{ sku: string; ok: boolean; error?: string }[]>(
            "/api/v1/supplier/stock",
            { method: "PUT", json: { items } },
          );
          const rows = r;
          const bad = rows.filter((x) => !x.ok);
          setReport(
            bad.length
              ? `${rows.length - bad.length} updated. Problems: ${bad.map((b) => `${b.sku} (${b.error ?? "failed"})`).join(", ")}`
              : `${rows.length} updated`,
          );
          router.refresh();
        } catch (err) {
          setReport(err instanceof Error ? err.message : "Could not save");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="stock-lines" className="block text-sm font-medium">
        Report your stock, one line per SKU
      </label>
      <textarea
        id="stock-lines"
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={"SKU-001-M, 12\nSKU-001-L, 4"}
        className="border-line bg-surface w-full rounded-md border p-3 font-mono text-sm"
      />
      <Button type="submit" disabled={busy || !text.trim()}>
        Update stock
      </Button>
      {report ? (
        <p role="status" className="text-sm">
          {report}
        </p>
      ) : null}
    </form>
  );
}
