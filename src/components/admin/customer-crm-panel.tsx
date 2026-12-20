"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

/** Admin-only segment tags and loyalty-points balance, editable from the customer detail page. */
export function CustomerCrmPanel({
  id,
  tags,
  loyaltyPoints,
}: {
  id: string;
  tags: string[];
  loyaltyPoints: number;
}) {
  const router = useRouter();
  const [tagDraft, setTagDraft] = useState("");
  const [busyTags, setBusyTags] = useState(false);
  const [pointsDraft, setPointsDraft] = useState("");
  const [busyPoints, setBusyPoints] = useState(false);

  async function saveTags(next: string[]) {
    setBusyTags(true);
    try {
      await apiFetch(`/api/v1/admin/customers/${id}`, { method: "POST", json: { tags: next } });
      toast.success("Tags updated");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update tags");
    } finally {
      setBusyTags(false);
    }
  }

  async function addTag() {
    const t = tagDraft.trim();
    if (!t || tags.includes(t)) return;
    setTagDraft("");
    await saveTags([...tags, t]);
  }

  async function adjustPoints(sign: 1 | -1) {
    const n = Number(pointsDraft);
    if (!Number.isInteger(n) || n <= 0) {
      toast.error("Enter a whole number of points");
      return;
    }
    setBusyPoints(true);
    try {
      await apiFetch(`/api/v1/admin/customers/${id}`, {
        method: "POST",
        json: { pointsAdjustment: sign * n },
      });
      toast.success(sign > 0 ? `Added ${n} points` : `Deducted ${n} points`);
      setPointsDraft("");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not adjust points");
    } finally {
      setBusyPoints(false);
    }
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="border-line bg-surface space-y-3 rounded-lg border p-5">
        <p className="text-ink-muted text-sm">Segment tags</p>
        <div className="flex flex-wrap gap-2">
          {tags.length === 0 ? (
            <span className="text-ink-muted text-xs">No tags yet.</span>
          ) : (
            tags.map((t) => (
              <span
                key={t}
                className="border-wine text-wine inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs"
              >
                {t}
                <button
                  type="button"
                  aria-label={`Remove ${t}`}
                  disabled={busyTags}
                  onClick={() => void saveTags(tags.filter((x) => x !== t))}
                  className="hover:text-danger"
                >
                  ×
                </button>
              </span>
            ))
          )}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void addTag();
          }}
        >
          <Input
            aria-label="Add tag"
            placeholder="e.g. VIP, Wholesale"
            value={tagDraft}
            onChange={(e) => setTagDraft(e.target.value)}
            maxLength={40}
            className="h-9"
          />
          <Button type="submit" size="sm" variant="outline" disabled={busyTags}>
            Add
          </Button>
        </form>
      </div>

      <div className="border-line bg-surface space-y-3 rounded-lg border p-5">
        <p className="text-ink-muted text-sm">Reward points</p>
        <p className="font-display text-wine text-3xl">{loyaltyPoints}</p>
        <Field id="points-delta" label="Adjust by">
          <Input
            id="points-delta"
            type="number"
            min={1}
            step={1}
            value={pointsDraft}
            onChange={(e) => setPointsDraft(e.target.value)}
            className="h-9"
          />
        </Field>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busyPoints}
            onClick={() => void adjustPoints(1)}
          >
            Add
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busyPoints}
            onClick={() => void adjustPoints(-1)}
          >
            Deduct
          </Button>
        </div>
      </div>
    </div>
  );
}
