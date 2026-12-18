"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AddressForm, type AddressView } from "@/components/checkout/address-form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

export function AddressBook({ initial }: { initial: AddressView[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(initial.length === 0);
  return (
    <div className="space-y-6">
      <ul className="grid gap-4 sm:grid-cols-2">
        {initial.map((a) => (
          <li
            key={a.id}
            className="border-line bg-surface rounded-lg border p-5 text-sm leading-relaxed"
          >
            <div className="mb-1 flex items-center gap-2">
              <strong>{a.name}</strong>
              {a.isDefault ? <Badge tone="gold">Default</Badge> : null}
            </div>
            {a.line1}
            {a.line2 ? `, ${a.line2}` : ""}
            {a.landmark ? `, near ${a.landmark}` : ""}
            <br />
            {a.city}, {a.state} {a.pincode}
            <br />
            {a.phone}
            <div className="mt-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  try {
                    await apiFetch(`/api/v1/addresses/${a.id}`, { method: "DELETE" });
                    toast.success("Address removed");
                    router.refresh();
                  } catch (e) {
                    toast.error(
                      e instanceof Error ? e.message : "Could not remove the address",
                    );
                  }
                }}
              >
                Remove
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {adding ? (
        <div className="border-line bg-surface rounded-lg border p-5">
          <AddressForm
            onSaved={() => {
              setAdding(false);
              router.refresh();
            }}
            onCancel={initial.length > 0 ? () => setAdding(false) : undefined}
          />
        </div>
      ) : (
        <Button variant="outline" onClick={() => setAdding(true)}>
          Add a new address
        </Button>
      )}
    </div>
  );
}
