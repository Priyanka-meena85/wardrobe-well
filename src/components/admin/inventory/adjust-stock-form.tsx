"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type Option = { id: string; label: string };

export function AdjustStockForm({
  warehouses,
  variants,
}: {
  warehouses: Option[];
  variants: Option[];
}) {
  const router = useRouter();
  const [f, setF] = useState({
    variantId: "",
    warehouseId: warehouses[0]?.id ?? "",
    delta: "",
    reason: "",
  });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  const select = "h-11 w-full rounded-md border border-line bg-surface px-3 text-sm";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch("/api/v1/admin/inventory/adjust", {
        method: "POST",
        json: { ...f, delta: Number(f.delta) },
      });
      toast.success("Stock updated");
      setF((p) => ({ ...p, delta: "", reason: "" }));
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update stock");
    } finally {
      setBusy(false);
    }
  }

  if (warehouses.length === 0) {
    return (
      <p className="text-ink-muted text-sm">
        Create a warehouse first, then you can add stock.
      </p>
    );
  }
  return (
    <form
      onSubmit={submit}
      className="border-line bg-surface grid gap-4 rounded-lg border p-5 sm:grid-cols-2 lg:grid-cols-5"
    >
      <Field id="a-var" label="Variant (SKU)">
        <select
          id="a-var"
          required
          className={select}
          value={f.variantId}
          onChange={(e) => set("variantId", e.target.value)}
        >
          <option value="">Choose…</option>
          {variants.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
      </Field>
      <Field id="a-wh" label="Warehouse">
        <select
          id="a-wh"
          required
          className={select}
          value={f.warehouseId}
          onChange={(e) => set("warehouseId", e.target.value)}
        >
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.label}
            </option>
          ))}
        </select>
      </Field>
      <Field id="a-delta" label="Change (+ add, − remove)">
        <Input
          id="a-delta"
          type="number"
          step={1}
          required
          value={f.delta}
          onChange={(e) => set("delta", e.target.value)}
        />
      </Field>
      <Field id="a-reason" label="Reason">
        <Input
          id="a-reason"
          required
          minLength={3}
          maxLength={300}
          value={f.reason}
          onChange={(e) => set("reason", e.target.value)}
          placeholder="Opening stock"
        />
      </Field>
      <div className="flex items-end">
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Saving…" : "Update stock"}
        </Button>
      </div>
    </form>
  );
}
