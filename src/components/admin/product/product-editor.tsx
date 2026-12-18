"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { ProductDetail } from "@/modules/catalogue/types";
import { toast } from "@/stores/toast-store";
import { BasicTab } from "./basic-tab";
import { MediaTab } from "./media-tab";
import { VariantsTab } from "./variants-tab";

const TABS = ["Basic", "Media", "Variants"] as const;

export type Category = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
};

export function ProductEditor({
  initial,
  categories,
  canPublish,
}: {
  initial: ProductDetail;
  categories: Category[];
  canPublish: boolean;
}) {
  const router = useRouter();
  const [product, setProduct] = useState(initial);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Basic");
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function reload() {
    setProduct(await apiFetch<ProductDetail>(`/api/v1/admin/products/${product.id}`));
  }

  async function setStatus(status: "PUBLISHED" | "DRAFT" | "ARCHIVED") {
    setBusy(true);
    setProblems([]);
    try {
      await apiFetch(`/api/v1/admin/products/${product.id}/status`, {
        method: "POST",
        json: { status },
      });
      toast.success(`Product ${status.toLowerCase()}`);
      await reload();
      router.refresh();
    } catch (e) {
      if (e instanceof ApiClientError && Array.isArray(e.details))
        setProblems(e.details as string[]);
      else toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-wine text-4xl">{product.name}</h1>
          <p className="text-ink-muted mt-1 flex items-center gap-2 text-sm">
            <Badge tone={product.status === "PUBLISHED" ? "success" : "neutral"}>
              {product.status}
            </Badge>
            /products/{product.slug}
          </p>
        </div>
        <div className="flex gap-2">
          {product.status === "PUBLISHED" ? (
            <>
              <a
                href={`/products/${product.slug}`}
                target="_blank"
                rel="noreferrer"
                className="border-wine text-wine inline-flex h-9 items-center rounded-md border px-3 text-sm"
              >
                View live
              </a>
              {canPublish ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setStatus("DRAFT")}
                >
                  Unpublish
                </Button>
              ) : null}
            </>
          ) : canPublish ? (
            <Button size="sm" disabled={busy} onClick={() => setStatus("PUBLISHED")}>
              Publish
            </Button>
          ) : (
            <p className="text-ink-muted text-sm">You can edit but not publish.</p>
          )}
        </div>
      </div>

      {problems.length > 0 ? (
        <div
          role="alert"
          className="border-danger/40 bg-danger/5 rounded-md border p-4 text-sm"
        >
          <p className="text-danger font-medium">Not ready to publish yet:</p>
          <ul className="mt-1 list-disc pl-5">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Product sections"
        className="border-line flex gap-1 border-b"
      >
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm",
              tab === t
                ? "border-wine text-wine"
                : "text-ink-muted hover:text-ink border-transparent",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === "Basic" ? (
          <BasicTab product={product} categories={categories} onSaved={setProduct} />
        ) : null}
        {tab === "Media" ? <MediaTab product={product} onChanged={reload} /> : null}
        {tab === "Variants" ? <VariantsTab product={product} onChanged={reload} /> : null}
      </div>
    </div>
  );
}
