"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type Row = { id: string; slug: string; title: string; category: string; status: string };

export function JournalManager({ posts }: { posts: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function remove(id: string) {
    if (!confirm("Delete this journal post?")) return;
    setBusy(id);
    try {
      await apiFetch(`/api/v1/admin/content/journal/${id}`, { method: "DELETE" });
      toast.success("Post deleted");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete post");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link href="/admin/content/journal/new">
          <Button size="sm">New post</Button>
        </Link>
      </div>
      <ul className="divide-line border-line bg-surface divide-y rounded-lg border text-sm">
        {posts.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 p-3.5">
            <div>
              <p className="font-medium">
                {p.title}{" "}
                <span className="text-ink-muted font-mono text-xs">/journal/{p.slug}</span>
              </p>
              <p className="text-ink-muted text-xs">{p.category}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={p.status === "published" ? "success" : "neutral"}>{p.status}</Badge>
              <Link href={`/admin/content/journal/${p.id}`}>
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
        {posts.length === 0 ? (
          <li className="text-ink-muted p-6 text-center">No journal posts yet.</li>
        ) : null}
      </ul>
    </div>
  );
}
