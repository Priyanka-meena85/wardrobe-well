"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { formatINR } from "@/lib/money";
import { toast } from "@/stores/toast-store";

type PO = {
  id: string;
  poNumber: string;
  supplierName: string;
  warehouseName: string;
  status: string;
  notes?: string;
  lines: {
    id: string;
    sku: string;
    quantity: number;
    receivedQuantity: number;
    unitCost: number;
  }[];
};

type Option = { id: string; label: string };

export function PurchaseOrdersManager({
  orders,
  suppliers,
  warehouses,
  variants,
  canWrite,
}: {
  orders: PO[];
  suppliers: Option[];
  warehouses: Option[];
  variants: Option[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? "");
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [quantity, setQuantity] = useState("10");
  const [unitCostRupees, setUnitCostRupees] = useState("1000");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch("/api/v1/admin/purchase-orders", {
        method: "POST",
        json: {
          supplierId,
          warehouseId,
          notes: notes || undefined,
          lines: [
            {
              variantId,
              quantity: Math.max(1, Number(quantity) || 1),
              unitCost: Math.max(0, Math.round((Number(unitCostRupees) || 0) * 100)),
            },
          ],
        },
      });
      toast.success("Purchase order created");
      setNotes("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create PO");
    } finally {
      setBusy(false);
    }
  }

  async function action(id: string, kind: "send" | "cancel") {
    setBusy(true);
    try {
      await apiFetch(`/api/v1/admin/purchase-orders/${id}/${kind}`, { method: "POST" });
      toast.success(kind === "send" ? "PO sent to supplier" : "PO cancelled");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  async function receiveAll(po: PO) {
    const receipts = po.lines
      .filter((l) => l.quantity - l.receivedQuantity > 0)
      .map((l) => ({ lineId: l.id, quantity: l.quantity - l.receivedQuantity }));
    if (receipts.length === 0) return;
    setBusy(true);
    try {
      await apiFetch(`/api/v1/admin/purchase-orders/${po.id}/receive`, {
        method: "POST",
        json: { receipts },
      });
      toast.success("Goods received into warehouse stock");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Receive failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {canWrite &&
      suppliers.length > 0 &&
      warehouses.length > 0 &&
      variants.length > 0 ? (
        <form
          onSubmit={create}
          className="border-line bg-surface space-y-4 rounded-lg border p-5"
        >
          <h2 className="font-heading text-wine text-xl">New Purchase Order</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="po-sup" label="Supplier">
              <select
                id="po-sup"
                className="border-line bg-surface h-11 w-full rounded-md border px-3 text-sm"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="po-wh" label="Deliver to warehouse">
              <select
                id="po-wh"
                className="border-line bg-surface h-11 w-full rounded-md border px-3 text-sm"
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="po-var" label="SKU / Variant">
              <select
                id="po-var"
                className="border-line bg-surface h-11 w-full rounded-md border px-3 text-sm"
                value={variantId}
                onChange={(e) => setVariantId(e.target.value)}
              >
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="po-qty" label="Quantity">
              <Input
                id="po-qty"
                inputMode="numeric"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value.replace(/\D/g, ""))}
                required
              />
            </Field>
            <Field id="po-cost" label="Unit wholesale cost (₹)">
              <Input
                id="po-cost"
                inputMode="numeric"
                value={unitCostRupees}
                onChange={(e) => setUnitCostRupees(e.target.value.replace(/\D/g, ""))}
                required
              />
            </Field>
            <Field id="po-notes" label="Notes (optional)">
              <Input
                id="po-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Dispatch instructions"
              />
            </Field>
          </div>
          <Button type="submit" disabled={busy}>
            Create draft PO
          </Button>
        </form>
      ) : null}

      <ul className="space-y-4">
        {orders.map((po) => (
          <li
            key={po.id}
            className="border-line bg-surface space-y-3 rounded-lg border p-5 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono font-medium">{po.poNumber}</p>
                <p className="text-ink-muted text-xs">
                  {po.supplierName} → {po.warehouseName}
                </p>
              </div>
              <Badge>{po.status.replaceAll("_", " ")}</Badge>
            </div>
            {po.notes ? <p className="text-ink-muted text-xs">{po.notes}</p> : null}
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-ink-muted border-line border-b">
                  <th className="py-1.5">SKU</th>
                  <th className="py-1.5">Ordered</th>
                  <th className="py-1.5">Received</th>
                  <th className="py-1.5">Unit cost</th>
                </tr>
              </thead>
              <tbody>
                {po.lines.map((l) => (
                  <tr key={l.id} className="border-line border-b last:border-0">
                    <td className="py-1.5 font-mono">{l.sku}</td>
                    <td className="py-1.5">{l.quantity}</td>
                    <td className="py-1.5">{l.receivedQuantity}</td>
                    <td className="py-1.5">{formatINR(l.unitCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {canWrite ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {po.status === "DRAFT" ? (
                  <Button size="sm" disabled={busy} onClick={() => action(po.id, "send")}>
                    Send to supplier
                  </Button>
                ) : null}
                {po.status === "SENT" || po.status === "PARTIALLY_RECEIVED" ? (
                  <Button size="sm" disabled={busy} onClick={() => receiveAll(po)}>
                    Receive remaining stock
                  </Button>
                ) : null}
                {(po.status === "DRAFT" || po.status === "SENT") &&
                po.lines.every((l) => l.receivedQuantity === 0) ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => action(po.id, "cancel")}
                  >
                    Cancel PO
                  </Button>
                ) : null}
              </div>
            ) : null}
          </li>
        ))}
        {orders.length === 0 ? (
          <li className="border-line bg-surface text-ink-muted rounded-lg border p-8 text-center">
            No purchase orders yet.
          </li>
        ) : null}
      </ul>
    </div>
  );
}
