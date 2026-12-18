"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

export function CouponForm() {
  const router = useRouter();
  const [f, setF] = useState({
    code: "",
    type: "PERCENT",
    value: "",
    min: "",
    max: "",
    limit: "",
    ends: "",
  });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const isPct = f.type === "PERCENT";
    try {
      await apiFetch("/api/v1/admin/coupons", {
        method: "POST",
        json: {
          code: f.code,
          type: f.type,
          value: isPct
            ? Math.round(Number(f.value) * 100)
            : Math.round(Number(f.value) * 100),
          minSubtotal: f.min ? Math.round(Number(f.min) * 100) : undefined,
          maxDiscount: isPct && f.max ? Math.round(Number(f.max) * 100) : undefined,
          usageLimit: f.limit ? Number(f.limit) : undefined,
          endsAt: f.ends ? new Date(f.ends).toISOString() : undefined,
        },
      });
      toast.success("Coupon created");
      setF({
        code: "",
        type: "PERCENT",
        value: "",
        min: "",
        max: "",
        limit: "",
        ends: "",
      });
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create coupon");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="border-line bg-surface grid gap-4 rounded-lg border p-5 sm:grid-cols-2 lg:grid-cols-4"
    >
      <Field id="c-code" label="Code">
        <Input
          id="c-code"
          required
          value={f.code}
          onChange={(e) => set("code", e.target.value.toUpperCase())}
          pattern="[A-Za-z0-9]{3,20}"
          placeholder="FESTIVE10"
        />
      </Field>
      <Field id="c-type" label="Type">
        <select
          id="c-type"
          value={f.type}
          onChange={(e) => set("type", e.target.value)}
          className="border-line bg-surface h-11 w-full rounded-md border px-3 text-sm"
        >
          <option value="PERCENT">Percent off</option>
          <option value="FIXED">Rupees off</option>
        </select>
      </Field>
      <Field id="c-val" label={f.type === "PERCENT" ? "Percent (e.g. 10)" : "Rupees off"}>
        <Input
          id="c-val"
          type="number"
          step="0.01"
          min="0.01"
          required
          value={f.value}
          onChange={(e) => set("value", e.target.value)}
        />
      </Field>
      <Field id="c-min" label="Minimum bag (₹)">
        <Input
          id="c-min"
          type="number"
          min="0"
          value={f.min}
          onChange={(e) => set("min", e.target.value)}
        />
      </Field>
      {f.type === "PERCENT" ? (
        <Field id="c-max" label="Max discount (₹)">
          <Input
            id="c-max"
            type="number"
            min="1"
            value={f.max}
            onChange={(e) => set("max", e.target.value)}
          />
        </Field>
      ) : null}
      <Field id="c-lim" label="Total uses">
        <Input
          id="c-lim"
          type="number"
          min="1"
          value={f.limit}
          onChange={(e) => set("limit", e.target.value)}
        />
      </Field>
      <Field id="c-end" label="Ends on">
        <Input
          id="c-end"
          type="date"
          value={f.ends}
          onChange={(e) => set("ends", e.target.value)}
        />
      </Field>
      <div className="flex items-end">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Create coupon"}
        </Button>
      </div>
    </form>
  );
}
