"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type Cat = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  sortOrder: number;
  status: string;
};

type Col = {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  status: string;
  productCount: number;
};

export function CategoriesManager({
  categories,
  collections,
  canWrite,
}: {
  categories: Cat[];
  collections: Col[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [catForm, setCatForm] = useState({ name: "", sortOrder: "0", parentId: "" });
  const [colForm, setColForm] = useState({ name: "", description: "", sortOrder: "0" });
  const [busy, setBusy] = useState(false);

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch("/api/v1/admin/categories", {
        method: "POST",
        json: {
          name: catForm.name,
          sortOrder: Number(catForm.sortOrder) || 0,
          ...(catForm.parentId ? { parentId: catForm.parentId } : {}),
        },
      });
      toast.success("Category created");
      setCatForm({ name: "", sortOrder: "0", parentId: "" });
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create category");
    } finally {
      setBusy(false);
    }
  }

  async function toggleCategoryStatus(c: Cat) {
    setBusy(true);
    try {
      await apiFetch(`/api/v1/admin/categories/${c.id}`, {
        method: "PATCH",
        json: { status: c.status === "ACTIVE" ? "HIDDEN" : "ACTIVE" },
      });
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update category");
    } finally {
      setBusy(false);
    }
  }

  async function deleteCategory(id: string) {
    setBusy(true);
    try {
      await apiFetch(`/api/v1/admin/categories/${id}`, { method: "DELETE" });
      toast.success("Category deleted");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete category");
    } finally {
      setBusy(false);
    }
  }

  async function addCollection(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch("/api/v1/admin/collections", {
        method: "POST",
        json: {
          name: colForm.name,
          description: colForm.description || undefined,
          sortOrder: Number(colForm.sortOrder) || 0,
        },
      });
      toast.success("Collection created");
      setColForm({ name: "", description: "", sortOrder: "0" });
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create collection");
    } finally {
      setBusy(false);
    }
  }

  async function deleteCollection(id: string) {
    setBusy(true);
    try {
      await apiFetch(`/api/v1/admin/collections/${id}`, { method: "DELETE" });
      toast.success("Collection deleted");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete collection");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section className="space-y-4">
        <h2 className="font-heading text-wine text-2xl">Categories</h2>
        {canWrite ? (
          <form
            onSubmit={addCategory}
            className="border-line bg-surface space-y-3 rounded-lg border p-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="cat-name" label="Category name">
                <Input
                  id="cat-name"
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="e.g. Ethnic Gowns"
                />
              </Field>
              <Field id="cat-sort" label="Sort order">
                <Input
                  id="cat-sort"
                  inputMode="numeric"
                  value={catForm.sortOrder}
                  onChange={(e) =>
                    setCatForm({
                      ...catForm,
                      sortOrder: e.target.value.replace(/\D/g, ""),
                    })
                  }
                />
              </Field>
            </div>
            <Field id="cat-parent" label="Parent category (optional)">
              <select
                id="cat-parent"
                className="border-line bg-surface h-11 w-full rounded-md border px-3 text-sm"
                value={catForm.parentId}
                onChange={(e) => setCatForm({ ...catForm, parentId: e.target.value })}
              >
                <option value="">Top-level category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Button type="submit" size="sm" disabled={busy}>
              Add category
            </Button>
          </form>
        ) : null}

        <ul className="divide-line border-line bg-surface divide-y rounded-lg border text-sm">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 p-3.5">
              <div>
                <p className="font-medium">
                  {c.name}{" "}
                  <span className="text-ink-muted font-mono text-xs">/{c.slug}</span>
                </p>
                <p className="text-ink-muted text-xs">Order: {c.sortOrder}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={c.status === "ACTIVE" ? "success" : "neutral"}>
                  {c.status}
                </Badge>
                {canWrite ? (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => toggleCategoryStatus(c)}
                    >
                      {c.status === "ACTIVE" ? "Hide" : "Show"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => deleteCategory(c.id)}
                    >
                      Delete
                    </Button>
                  </>
                ) : null}
              </div>
            </li>
          ))}
          {categories.length === 0 ? (
            <li className="text-ink-muted p-6 text-center">No categories in DB yet.</li>
          ) : null}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-wine text-2xl">Collections</h2>
        {canWrite ? (
          <form
            onSubmit={addCollection}
            className="border-line bg-surface space-y-3 rounded-lg border p-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="col-name" label="Collection name">
                <Input
                  id="col-name"
                  required
                  value={colForm.name}
                  onChange={(e) => setColForm({ ...colForm, name: e.target.value })}
                  placeholder="e.g. Wedding Trousseau"
                />
              </Field>
              <Field id="col-sort" label="Sort order">
                <Input
                  id="col-sort"
                  inputMode="numeric"
                  value={colForm.sortOrder}
                  onChange={(e) =>
                    setColForm({
                      ...colForm,
                      sortOrder: e.target.value.replace(/\D/g, ""),
                    })
                  }
                />
              </Field>
            </div>
            <Field id="col-desc" label="Description (optional)">
              <Input
                id="col-desc"
                value={colForm.description}
                onChange={(e) => setColForm({ ...colForm, description: e.target.value })}
                placeholder="Editorial summary"
              />
            </Field>
            <Button type="submit" size="sm" disabled={busy}>
              Add collection
            </Button>
          </form>
        ) : null}

        <ul className="divide-line border-line bg-surface divide-y rounded-lg border text-sm">
          {collections.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 p-3.5">
              <div>
                <p className="font-medium">
                  {c.name}{" "}
                  <span className="text-ink-muted font-mono text-xs">/{c.slug}</span>
                </p>
                <p className="text-ink-muted text-xs">
                  {c.productCount} product(s) · Order: {c.sortOrder}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={c.status === "ACTIVE" ? "success" : "neutral"}>
                  {c.status}
                </Badge>
                {canWrite ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => deleteCollection(c.id)}
                  >
                    Delete
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
          {collections.length === 0 ? (
            <li className="text-ink-muted p-6 text-center">No collections in DB yet.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}
