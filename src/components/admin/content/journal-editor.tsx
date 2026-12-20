"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type FormState = {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readMinutes: string;
  paragraphs: string;
  status: "published" | "draft";
  seoTitle: string;
  seoDescription: string;
};

export function JournalEditor({
  initial,
}: {
  initial?: {
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    category: string;
    readMinutes: number;
    paragraphs: string[];
    status: "published" | "draft";
    seo: { title?: string; description?: string };
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<FormState>(
    initial
      ? {
          id: initial.id,
          slug: initial.slug,
          title: initial.title,
          excerpt: initial.excerpt,
          category: initial.category,
          readMinutes: String(initial.readMinutes),
          paragraphs: initial.paragraphs.join("\n"),
          status: initial.status,
          seoTitle: initial.seo.title ?? "",
          seoDescription: initial.seo.description ?? "",
        }
      : {
          slug: "",
          title: "",
          excerpt: "",
          category: "Style guide",
          readMinutes: "3",
          paragraphs: "",
          status: "draft",
          seoTitle: "",
          seoDescription: "",
        },
  );

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      slug: form.slug,
      title: form.title,
      excerpt: form.excerpt,
      category: form.category,
      readMinutes: Number(form.readMinutes) || 1,
      paragraphs: form.paragraphs.split("\n").map((p) => p.trim()).filter(Boolean),
      status: form.status,
      seo: { title: form.seoTitle || undefined, description: form.seoDescription || undefined },
    };
    try {
      if (form.id) {
        await apiFetch(`/api/v1/admin/content/journal/${form.id}`, {
          method: "PATCH",
          json: payload,
        });
        toast.success("Post saved");
      } else {
        await apiFetch("/api/v1/admin/content/journal", { method: "POST", json: payload });
        toast.success("Post created");
      }
      router.push("/admin/content/journal");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save post");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="max-w-3xl space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="slug" label="Slug (URL: /journal/…)">
          <Input
            id="slug"
            required
            disabled={!!form.id}
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })}
          />
        </Field>
        <Field id="status" label="Status">
          <select
            id="status"
            className="border-line bg-surface h-11 w-full rounded-md border px-3 text-sm"
            value={form.status}
            onChange={(e) =>
              setForm({ ...form, status: e.target.value as "published" | "draft" })
            }
          >
            <option value="draft">Draft (hidden from the storefront)</option>
            <option value="published">Published</option>
          </select>
        </Field>
      </div>
      <Field id="title" label="Title">
        <Input
          id="title"
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="category" label="Category">
          <Input
            id="category"
            required
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            placeholder="e.g. Style guide"
          />
        </Field>
        <Field id="read-minutes" label="Read time (minutes)">
          <Input
            id="read-minutes"
            inputMode="numeric"
            value={form.readMinutes}
            onChange={(e) =>
              setForm({ ...form, readMinutes: e.target.value.replace(/\D/g, "") })
            }
          />
        </Field>
      </div>
      <Field id="excerpt" label="Excerpt (shown in the journal list)">
        <Textarea
          id="excerpt"
          required
          rows={2}
          value={form.excerpt}
          onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
        />
      </Field>
      <Field id="paragraphs" label="Body (one paragraph per line)">
        <Textarea
          id="paragraphs"
          required
          rows={8}
          value={form.paragraphs}
          onChange={(e) => setForm({ ...form, paragraphs: e.target.value })}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="seo-title" label="SEO title (optional)">
          <Input
            id="seo-title"
            maxLength={70}
            value={form.seoTitle}
            onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
          />
        </Field>
        <Field id="seo-description" label="SEO description (optional)">
          <Input
            id="seo-description"
            maxLength={160}
            value={form.seoDescription}
            onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
          />
        </Field>
      </div>
      <Button type="submit" disabled={busy}>
        {form.id ? "Save post" : "Create post"}
      </Button>
    </form>
  );
}
