"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type Measurements = {
  bust?: string;
  waist?: string;
  hips?: string;
  length?: string;
  shoulder?: string;
  note?: string;
};

export function ProfileForm({
  initial,
}: {
  initial: {
    name: string;
    phone: string;
    measurements: Measurements;
    deletionRequestedAt: string | null;
  };
}) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone);
  const [m, setM] = useState<Measurements>(initial.measurements);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch("/api/v1/account/profile", {
        method: "PATCH",
        json: { name, phone, measurements: m },
      });
      toast.success("Profile & measurements saved");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setBusy(false);
    }
  }

  async function requestDeletion() {
    setBusy(true);
    try {
      await apiFetch("/api/v1/account/profile", { method: "DELETE" });
      toast.success("Account deletion request submitted");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit request");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={save}
        className="border-line bg-surface space-y-6 rounded-lg border p-6"
      >
        <h2 className="font-heading text-wine text-2xl">
          Profile &amp; Saved Measurements
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="prof-name" label="Full name">
            <Input
              id="prof-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </Field>
          <Field id="prof-phone" label="Mobile number">
            <Input
              id="prof-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+9198XXXXXXXX"
            />
          </Field>
        </div>

        <div className="border-line border-t pt-5">
          <p className="mb-3 text-sm font-medium">
            Saved measurements (used to pre-fill made-to-order stitching)
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {(["bust", "waist", "hips", "length", "shoulder"] as const).map((k) => (
              <Field
                key={k}
                id={`m-${k}`}
                label={`${k[0]!.toUpperCase()}${k.slice(1)} (in)`}
              >
                <Input
                  id={`m-${k}`}
                  value={m[k] ?? ""}
                  onChange={(e) => setM({ ...m, [k]: e.target.value })}
                  placeholder="e.g. 34"
                />
              </Field>
            ))}
          </div>
          <div className="mt-3">
            <Field id="m-note" label="Fit or tailoring preference">
              <Input
                id="m-note"
                value={m.note ?? ""}
                onChange={(e) => setM({ ...m, note: e.target.value })}
                placeholder="e.g. Prefer padded blouse, relaxed waist"
              />
            </Field>
          </div>
        </div>

        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save profile & measurements"}
        </Button>
      </form>

      <div className="border-line bg-surface rounded-lg border p-6">
        <h2 className="font-heading text-wine text-xl">Data &amp; account deletion</h2>
        {initial.deletionRequestedAt ? (
          <p className="text-ink-muted mt-2 text-sm">
            Deletion request received on{" "}
            {new Date(initial.deletionRequestedAt).toLocaleDateString("en-IN")}. Our care
            team will process it once any active orders settle.
          </p>
        ) : (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="text-ink-muted text-sm">
              Request permanent deletion of your profile and saved addresses.
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={requestDeletion}
            >
              Request account deletion
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
