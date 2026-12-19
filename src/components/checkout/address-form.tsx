"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch, ApiClientError } from "@/lib/api/client";
import { STATE_NAMES } from "@/modules/orders/constants";

export type AddressView = {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
};

const EMPTY = {
  name: "",
  phone: "",
  line1: "",
  line2: "",
  landmark: "",
  city: "",
  state: "",
  pincode: "",
};

export function AddressForm({
  onSaved,
  onCancel,
}: {
  onSaved: (a: AddressView) => void;
  onCancel?: () => void;
}) {
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof EMPTY, v: string) => setF((p) => ({ ...p, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const saved = await apiFetch<AddressView>("/api/v1/addresses", {
        method: "POST",
        json: { ...f, line2: f.line2 || undefined, landmark: f.landmark || undefined },
      });
      setF(EMPTY);
      onSaved(saved);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Could not save the address",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field id="a-name" label="Full name">
        <Input
          id="a-name"
          value={f.name}
          onChange={(e) => set("name", e.target.value)}
          autoComplete="name"
          required
        />
      </Field>
      <Field id="a-phone" label="Mobile number">
        <Input
          id="a-phone"
          value={f.phone}
          onChange={(e) => set("phone", e.target.value)}
          inputMode="tel"
          autoComplete="tel"
          placeholder="98765 43210"
          required
        />
      </Field>
      <div className="sm:col-span-2">
        <Field id="a-line1" label="Address">
          <Input
            id="a-line1"
            value={f.line1}
            onChange={(e) => set("line1", e.target.value)}
            autoComplete="address-line1"
            placeholder="House no., street"
            required
          />
        </Field>
      </div>
      <Field id="a-line2" label="Area (optional)">
        <Input
          id="a-line2"
          value={f.line2}
          onChange={(e) => set("line2", e.target.value)}
          autoComplete="address-line2"
        />
      </Field>
      <Field id="a-landmark" label="Landmark (optional)">
        <Input
          id="a-landmark"
          value={f.landmark}
          onChange={(e) => set("landmark", e.target.value)}
        />
      </Field>
      <Field id="a-city" label="City">
        <Input
          id="a-city"
          value={f.city}
          onChange={(e) => set("city", e.target.value)}
          autoComplete="address-level2"
          required
        />
      </Field>
      <Field id="a-pin" label="Pincode">
        <Input
          id="a-pin"
          value={f.pincode}
          onChange={(e) => set("pincode", e.target.value)}
          inputMode="numeric"
          maxLength={6}
          autoComplete="postal-code"
          required
        />
      </Field>
      <div className="sm:col-span-2">
        <Field id="a-state" label="State">
          <select
            id="a-state"
            value={f.state}
            onChange={(e) => set("state", e.target.value)}
            required
            className="border-line bg-surface focus-visible:border-wine h-11 w-full rounded-md border px-3 text-sm disabled:opacity-50"
          >
            <option value="">Select a state</option>
            {STATE_NAMES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {error ? (
        <p role="alert" className="text-danger text-sm sm:col-span-2">
          {error}
        </p>
      ) : null}
      <div className="flex gap-3 sm:col-span-2">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save address"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
