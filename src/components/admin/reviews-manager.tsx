"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type ReviewRow = {
  id: string;
  productName: string;
  authorName: string;
  rating: number;
  title?: string;
  body: string;
  verifiedPurchase: boolean;
  createdAt: string;
};

export function ReviewsManager({
  reviews,
  canWrite,
}: {
  reviews: ReviewRow[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function moderate(id: string, status: "APPROVED" | "REJECTED") {
    setBusy(id);
    try {
      await apiFetch(`/api/v1/admin/reviews/${id}/moderate`, {
        method: "POST",
        json: { status },
      });
      toast.success(`Review ${status.toLowerCase()}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not moderate review");
    } finally {
      setBusy(null);
    }
  }

  return (
    <ul className="space-y-4">
      {reviews.map((r) => (
        <li
          key={r.id}
          className="border-line bg-surface space-y-2 rounded-lg border p-5 text-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium">{r.productName}</p>
              <p className="text-ink-muted text-xs">
                {r.authorName} · {"★".repeat(r.rating)}
                {r.verifiedPurchase ? " · Verified purchase" : ""} ·{" "}
                {new Date(r.createdAt).toLocaleDateString("en-IN")}
              </p>
            </div>
            <Badge tone="warning">Pending</Badge>
          </div>
          {r.title ? <p className="font-medium">{r.title}</p> : null}
          <p className="text-ink-muted">{r.body}</p>
          {canWrite ? (
            <div className="flex gap-2 pt-2">
              <Button
                size="sm"
                disabled={busy === r.id}
                onClick={() => moderate(r.id, "APPROVED")}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy === r.id}
                onClick={() => moderate(r.id, "REJECTED")}
              >
                Reject
              </Button>
            </div>
          ) : null}
        </li>
      ))}
      {reviews.length === 0 ? (
        <li className="border-line bg-surface text-ink-muted rounded-lg border p-8 text-center">
          No pending reviews to moderate.
        </li>
      ) : null}
    </ul>
  );
}
