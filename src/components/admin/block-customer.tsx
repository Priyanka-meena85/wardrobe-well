"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

export function BlockCustomer({
  id,
  blocked,
  reason,
}: {
  id: string;
  blocked: boolean;
  reason?: string;
}) {
  const router = useRouter();
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);
  async function go(next: boolean) {
    setBusy(true);
    try {
      await apiFetch(`/api/v1/admin/customers/${id}`, {
        method: "POST",
        json: { blocked: next, reason: why || undefined },
      });
      toast.success(next ? "Customer blocked and signed out" : "Customer unblocked");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }
  return blocked ? (
    <div className="border-line bg-surface flex flex-wrap items-center gap-4 rounded-lg border p-4 text-sm">
      <span>Blocked{reason ? `: ${reason}` : ""}.</span>
      <Button variant="outline" size="sm" disabled={busy} onClick={() => go(false)}>
        Unblock
      </Button>
    </div>
  ) : (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm("Block this customer? They are signed out and cannot sign in."))
          void go(true);
      }}
    >
      <Field id="block-why" label="Block this customer: reason">
        <Input id="block-why" value={why} onChange={(e) => setWhy(e.target.value)} />
      </Field>
      <Button type="submit" variant="outline" disabled={busy}>
        Block
      </Button>
    </form>
  );
}
