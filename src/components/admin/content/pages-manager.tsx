"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type Row = { id: string; slug: string; title: string; eyebrow: string; status: string };

export function PagesManager({ pages }: { pages: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function remove(id: string) {
    if (!confirm("Delete this page? It will stop rendering on the storefront.")) return;
    setBusy(id);
    try {
      await apiFetch(`/api/v1/admin/content/pages/${id}`, { method: "DELETE" });
      toast.success("Page deleted");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete page");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link href="/admin/content/pages/new">
          <Button size="sm">New page</Button>
        </Link>
      </div>
      <ul className="divide-line border-line bg-surface divide-y rounded-lg border text-sm">
        {pages.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 p-3.5">
            <div>
              <p className="font-medium">
                {p.title} <span className="text-ink-muted font-mono text-xs">/pages/{p.slug}</span>
              </p>
              <p className="text-ink-muted text-xs">{p.eyebrow}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={p.status === "published" ? "success" : "neutral"}>{p.status}</Badge>
              <Link href={`/admin/content/pages/${p.id}`}>
                <Button size="sm" variant="ghost">
                  Edit
                </Button>
              </Link>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy === p.id}
                onClick={() => remove(p.id)}
              >
                Delete
              </Button>
            </div>
          </li>
        ))}
        {pages.length === 0 ? (
          <li className="text-ink-muted p-6 text-center">No pages yet.</li>
        ) : null}
      </ul>
    </div>
  );
}
