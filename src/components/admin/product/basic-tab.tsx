"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import type { ProductDetail } from "@/modules/catalogue/types";
import { toast } from "@/stores/toast-store";
import type { Category } from "./product-editor";

const csv = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const area = "w-full rounded-md border border-line bg-surface p-3 text-sm";

export function BasicTab({
  product,
  categories,
  onSaved,
}: {
  product: ProductDetail;
  categories: Category[];
  onSaved: (p: ProductDetail) => void;
}) {
  const [f, setF] = useState({
    name: product.name,
    shortDescription: product.shortDescription ?? "",
    description: product.description ?? "",
    categoryIds: product.categories.map((c) => c.id),
    subcategory: product.subcategory ?? "",
    pattern: product.pattern ?? "",
    fit: product.fit ?? "",
    isFeatured: product.isFeatured,
    isBestseller: product.isBestseller,
    isNewArrival: product.isNewArrival,
    fabric: product.fabric ?? "",
    workType: product.workType ?? "",
    occasion: product.occasion.join(", "),
    tags: product.tags.join(", "),
    careInstructions: product.careInstructions ?? "",
    isMadeToOrderAvailable: product.isMadeToOrderAvailable,
    seoTitle: product.seo?.title ?? "",
    seoDescription: product.seo?.description ?? "",
  });
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((p) => ({ ...p, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = {
        name: f.name,
        shortDescription: f.shortDescription || undefined,
        description: f.description || undefined,
        categoryIds: f.categoryIds,
        subcategory: f.subcategory || undefined,
        pattern: f.pattern || undefined,
        fit: f.fit || undefined,
        isFeatured: f.isFeatured,
        isBestseller: f.isBestseller,
        isNewArrival: f.isNewArrival,
        fabric: f.fabric || undefined,
        workType: f.workType || undefined,
        occasion: csv(f.occasion),
        tags: csv(f.tags),
        careInstructions: f.careInstructions || undefined,
        isMadeToOrderAvailable: f.isMadeToOrderAvailable,
        seo: {
          title: f.seoTitle || undefined,
          description: f.seoDescription || undefined,
        },
      };
      onSaved(
        await apiFetch<ProductDetail>(`/api/v1/admin/products/${product.id}`, {
          method: "PATCH",
          json: body,
        }),
      );
      toast.success("Saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="grid max-w-3xl gap-5">
      <Field id="name" label="Product name">
        <Input
          id="name"
          value={f.name}
          onChange={(e) => set("name", e.target.value)}
          required
          minLength={2}
          maxLength={160}
        />
      </Field>
      <Field id="short" label="Short description (cards and search)">
        <Input
          id="short"
          value={f.shortDescription}
          onChange={(e) => set("shortDescription", e.target.value)}
          maxLength={300}
        />
      </Field>
      <Field id="desc" label="Description (required to publish)">
        <textarea
          id="desc"
          className={area}
          rows={6}
          value={f.description}
          onChange={(e) => set("description", e.target.value)}
          maxLength={10000}
        />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Categories</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => {
            const on = f.categoryIds.includes(c.id);
            return (
              <label
                key={c.id}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${on ? "border-wine bg-wine-50 text-wine" : "border-line"}`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() =>
                    set(
                      "categoryIds",
                      on
                        ? f.categoryIds.filter((x) => x !== c.id)
                        : [...f.categoryIds, c.id],
                    )
                  }
                />
                {c.name}
              </label>
            );
          })}
          {categories.length === 0 ? (
            <p className="text-ink-muted text-sm">
              No categories yet. Run npm run db:seed.
            </p>
          ) : null}
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="fabric" label="Fabric">
          <Input
            id="fabric"
            value={f.fabric}
            onChange={(e) => set("fabric", e.target.value)}
            maxLength={80}
          />
        </Field>
        <Field id="sub" label="Subcategory">
          <Input
            id="sub"
            value={f.subcategory}
            onChange={(e) => set("subcategory", e.target.value)}
            maxLength={60}
          />
        </Field>
        <Field id="pattern" label="Pattern">
          <Input
            id="pattern"
            value={f.pattern}
            onChange={(e) => set("pattern", e.target.value)}
            maxLength={60}
          />
        </Field>
        <Field id="fit" label="Fit">
          <Input
            id="fit"
            value={f.fit}
            onChange={(e) => set("fit", e.target.value)}
            maxLength={60}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-5 text-sm sm:col-span-2">
          {(
            [
              ["isNewArrival", "New arrival"],
              ["isBestseller", "Bestseller"],
              ["isFeatured", "Featured"],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={f[k]}
                onChange={(e) => set(k, e.target.checked)}
              />
              {label}
            </label>
          ))}
        </div>
        <Field id="work" label="Work type">
          <Input
            id="work"
            value={f.workType}
            onChange={(e) => set("workType", e.target.value)}
            maxLength={80}
          />
        </Field>
        <Field id="occ" label="Occasions (comma separated)">
          <Input
            id="occ"
            value={f.occasion}
            onChange={(e) => set("occasion", e.target.value)}
            placeholder="wedding, festive"
          />
        </Field>
        <Field id="tags" label="Tags (comma separated)">
          <Input id="tags" value={f.tags} onChange={(e) => set("tags", e.target.value)} />
        </Field>
      </div>
      <Field id="care" label="Care instructions">
        <Input
          id="care"
          value={f.careInstructions}
          onChange={(e) => set("careInstructions", e.target.value)}
          maxLength={1000}
        />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={f.isMadeToOrderAvailable}
          onChange={(e) => set("isMadeToOrderAvailable", e.target.checked)}
        />
        Made-to-order available
      </label>
      <fieldset className="border-line grid gap-5 rounded-md border p-4">
        <legend className="px-1 text-sm font-medium">SEO</legend>
        <Field id="seot" label={`Title (${f.seoTitle.length}/70)`}>
          <Input
            id="seot"
            value={f.seoTitle}
            onChange={(e) => set("seoTitle", e.target.value)}
            maxLength={70}
          />
        </Field>
        <Field id="seod" label={`Description (${f.seoDescription.length}/160)`}>
          <Input
            id="seod"
            value={f.seoDescription}
            onChange={(e) => set("seoDescription", e.target.value)}
            maxLength={160}
          />
        </Field>
      </fieldset>
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
