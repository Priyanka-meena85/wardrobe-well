"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { formatINR } from "@/lib/money";
import { FULFILLMENT_POLICIES } from "@/modules/catalogue/constants";
import type { ProductDetail, VariantDTO } from "@/modules/catalogue/types";
import { toast } from "@/stores/toast-store";

const blank = {
  sku: "",
  size: "",
  color: "",
  colorHex: "",
  mrp: "",
  selling: "",
  policy: "OWN_ONLY",
  lead: "",
  active: true,
};

export function VariantsTab({
  product,
  onChanged,
}: {
  product: ProductDetail;
  onChanged: () => Promise<void>;
}) {
  const [f, setF] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof blank, v: string | boolean) =>
    setF((p) => ({ ...p, [k]: v }));

  function edit(v: VariantDTO) {
    setEditing(v.id);
    setF({
      sku: v.sku,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex ?? "",
      mrp: String(v.mrp / 100),
      selling: String(v.selling / 100),
      policy: v.fulfillmentPolicy,
      lead: v.productionLeadDays ? String(v.productionLeadDays) : "",
      active: v.status === "ACTIVE",
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = {
        sku: f.sku,
        size: f.size,
        color: f.color,
        colorHex: f.colorHex || undefined,
        mrp: Math.round(Number(f.mrp) * 100),
        selling: Math.round(Number(f.selling) * 100),
        fulfillmentPolicy: f.policy,
        productionLeadDays: f.lead ? Number(f.lead) : undefined,
        status: f.active ? "ACTIVE" : "INACTIVE",
      };
      const base = `/api/v1/admin/products/${product.id}/variants`;
      if (editing) await apiFetch(`${base}/${editing}`, { method: "PATCH", json: body });
      else await apiFetch(base, { method: "POST", json: body });
      setF(blank);
      setEditing(null);
      await onChanged();
      toast.success("Variant saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save variant");
    } finally {
      setBusy(false);
    }
  }

  async function del(id: string) {
    if (!confirm("Delete this variant?")) return;
    try {
      await apiFetch(`/api/v1/admin/products/${product.id}/variants/${id}`, {
        method: "DELETE",
      });
      await onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <div className="space-y-8">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-line text-ink-muted border-b">
            <tr>
              {["SKU", "Colour", "Size", "MRP", "Price", "Source", "Status", ""].map(
                (h) => (
                  <th key={h} className="px-2 py-2 font-medium">
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {product.variants.map((v) => (
              <tr key={v.id} className="border-line border-b">
                <td className="px-2 py-2 font-mono text-xs">{v.sku}</td>
                <td className="px-2 py-2">{v.color}</td>
                <td className="px-2 py-2">{v.size}</td>
                <td className="px-2 py-2">{formatINR(v.mrp)}</td>
                <td className="px-2 py-2">{formatINR(v.selling)}</td>
                <td className="px-2 py-2 text-xs">{v.fulfillmentPolicy}</td>
                <td className="px-2 py-2">
                  <Badge tone={v.status === "ACTIVE" ? "success" : "neutral"}>
                    {v.status}
                  </Badge>
                </td>
                <td className="space-x-2 px-2 py-2 text-right">
                  <Button size="sm" variant="ghost" onClick={() => edit(v)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => del(v.id)}>
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
            {product.variants.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-ink-muted px-2 py-6 text-center">
                  No variants yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <form
        onSubmit={save}
        className="border-line bg-surface grid max-w-3xl gap-4 rounded-lg border p-5 sm:grid-cols-3"
      >
        <h2 className="font-heading text-lg sm:col-span-3">
          {editing ? "Edit variant" : "Add variant"}
        </h2>
        <Field id="v-sku" label="SKU">
          <Input
            id="v-sku"
            value={f.sku}
            onChange={(e) => set("sku", e.target.value.toUpperCase())}
            required
            placeholder="AAV-001-WM"
          />
        </Field>
        <Field id="v-color" label="Colour">
          <Input
            id="v-color"
            value={f.color}
            onChange={(e) => set("color", e.target.value)}
            required
          />
        </Field>
        <Field id="v-hex" label="Colour hex (optional)">
          <Input
            id="v-hex"
            value={f.colorHex}
            onChange={(e) => set("colorHex", e.target.value)}
            placeholder="#762F3A"
            pattern="#[0-9a-fA-F]{6}"
          />
        </Field>
        <Field id="v-size" label="Size">
          <Input
            id="v-size"
            value={f.size}
            onChange={(e) => set("size", e.target.value)}
            required
            placeholder="M"
          />
        </Field>
        <Field id="v-mrp" label="MRP (₹)">
          <Input
            id="v-mrp"
            type="number"
            min={0}
            step="0.01"
            value={f.mrp}
            onChange={(e) => set("mrp", e.target.value)}
            required
          />
        </Field>
        <Field id="v-sell" label="Selling price (₹)">
          <Input
            id="v-sell"
            type="number"
            min={0}
            step="0.01"
            value={f.selling}
            onChange={(e) => set("selling", e.target.value)}
            required
          />
        </Field>
        <Field id="v-pol" label="Fulfilment policy">
          <select
            id="v-pol"
            value={f.policy}
            onChange={(e) => set("policy", e.target.value)}
            className="border-line bg-surface h-11 w-full rounded-md border px-3 text-sm"
          >
            {FULFILLMENT_POLICIES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>
        <Field id="v-lead" label="Production days (made to order)">
          <Input
            id="v-lead"
            type="number"
            min={1}
            max={120}
            value={f.lead}
            onChange={(e) => set("lead", e.target.value)}
          />
        </Field>
        <label className="flex items-end gap-2 pb-3 text-sm">
          <input
            type="checkbox"
            checked={f.active}
            onChange={(e) => set("active", e.target.checked)}
          />{" "}
          Active
        </label>
        <div className="flex gap-2 sm:col-span-3">
          <Button type="submit" disabled={busy}>
            {editing ? "Save variant" : "Add variant"}
          </Button>
          {editing ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditing(null);
                setF(blank);
              }}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
