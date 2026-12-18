"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

export function NewProductForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { id } = await apiFetch<{ id: string }>("/api/v1/admin/products", {
        method: "POST",
        json: { name },
      });
      router.push(`/admin/products/${id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create product");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={create} className="max-w-md space-y-4">
      <Field id="n" label="Product name">
        <Input
          id="n"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          minLength={2}
          maxLength={160}
          placeholder="Royal Zari Anarkali"
        />
      </Field>
      <p className="text-ink-muted text-sm">
        Creates a draft. You add images, variants and details next, then publish.
      </p>
      <Button type="submit" disabled={busy}>
        {busy ? "Creating…" : "Create draft"}
      </Button>
    </form>
  );
}
