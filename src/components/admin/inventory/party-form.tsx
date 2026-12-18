"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

/** Create form shared by warehouses and suppliers. */
export function PartyForm({ kind }: { kind: "warehouse" | "supplier" }) {
  const router = useRouter();
  const [f, setF] = useState({ name: "", code: "", city: "", email: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const body =
      kind === "warehouse"
        ? { name: f.name, code: f.code, city: f.city || undefined }
        : {
            name: f.name,
            code: f.code,
            email: f.email || undefined,
            phone: f.phone || undefined,
          };
    try {
      await apiFetch(`/api/v1/admin/${kind}s`, { method: "POST", json: body });
      toast.success(`${kind === "warehouse" ? "Warehouse" : "Supplier"} added`);
      setF({ name: "", code: "", city: "", email: "", phone: "" });
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="border-line bg-surface grid gap-4 rounded-lg border p-5 sm:grid-cols-2 lg:grid-cols-4"
    >
      <Field id="p-name" label="Name">
        <Input
          id="p-name"
          required
          minLength={2}
          value={f.name}
          onChange={(e) => set("name", e.target.value)}
        />
      </Field>
      <Field id="p-code" label="Code">
        <Input
          id="p-code"
          required
          value={f.code}
          onChange={(e) => set("code", e.target.value.toUpperCase())}
          placeholder={kind === "warehouse" ? "WH-JAIPUR" : "SUP-WEAVER"}
          pattern="[A-Za-z0-9-]{2,20}"
        />
      </Field>
      {kind === "warehouse" ? (
        <Field id="p-city" label="City">
          <Input
            id="p-city"
            value={f.city}
            onChange={(e) => set("city", e.target.value)}
          />
        </Field>
      ) : (
        <>
          <Field id="p-email" label="Email">
            <Input
              id="p-email"
              type="email"
              value={f.email}
              onChange={(e) => set("email", e.target.value)}
            />
          </Field>
          <Field id="p-phone" label="Phone (+91…)">
            <Input
              id="p-phone"
              value={f.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="+919876543210"
            />
          </Field>
        </>
      )}
      <div className="flex items-end">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : `Add ${kind}`}
        </Button>
      </div>
    </form>
  );
}
