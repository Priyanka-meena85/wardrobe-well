"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type Section = { heading: string; paragraphs: string; bullets: string };
type PageData = {
  id?: string;
  slug: string;
  title: string;
  eyebrow: string;
  intro: string;
  status: "published" | "draft";
  sections: Section[];
  seoTitle: string;
  seoDescription: string;
};

const emptySection = (): Section => ({ heading: "", paragraphs: "", bullets: "" });

function toFormSections(
  sections: { heading?: string; paragraphs: string[]; bullets?: string[] }[],
): Section[] {
  if (sections.length === 0) return [emptySection()];
  return sections.map((s) => ({
    heading: s.heading ?? "",
    paragraphs: s.paragraphs.join("\n"),
    bullets: (s.bullets ?? []).join("\n"),
  }));
}

export function PageEditor({
  initial,
}: {
  initial?: {
    id: string;
    slug: string;
    title: string;
    eyebrow: string;
    intro: string;
    status: "published" | "draft";
    sections: { heading?: string; paragraphs: string[]; bullets?: string[] }[];
    seo: { title?: string; description?: string };
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<PageData>(
    initial
      ? {
          id: initial.id,
          slug: initial.slug,
          title: initial.title,
          eyebrow: initial.eyebrow,
          intro: initial.intro,
          status: initial.status,
          sections: toFormSections(initial.sections),
          seoTitle: initial.seo.title ?? "",
          seoDescription: initial.seo.description ?? "",
        }
      : {
          slug: "",
          title: "",
          eyebrow: "",
          intro: "",
          status: "draft",
          sections: [emptySection()],
          seoTitle: "",
          seoDescription: "",
        },
  );

  function updateSection(i: number, patch: Partial<Section>) {
    setForm((f) => ({
      ...f,
      sections: f.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)),
    }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      slug: form.slug,
      title: form.title,
      eyebrow: form.eyebrow,
      intro: form.intro,
      status: form.status,
      sections: form.sections
        .filter((s) => s.heading.trim() || s.paragraphs.trim())
        .map((s) => ({
          heading: s.heading.trim() || undefined,
          paragraphs: s.paragraphs.split("\n").map((p) => p.trim()).filter(Boolean),
          bullets: s.bullets.trim()
            ? s.bullets.split("\n").map((b) => b.trim()).filter(Boolean)
            : undefined,
        })),
      seo: { title: form.seoTitle || undefined, description: form.seoDescription || undefined },
    };
    try {
      if (form.id) {
        await apiFetch(`/api/v1/admin/content/pages/${form.id}`, {
          method: "PATCH",
          json: payload,
        });
        toast.success("Page saved");
      } else {
        await apiFetch("/api/v1/admin/content/pages", { method: "POST", json: payload });
        toast.success("Page created");
      }
      router.push("/admin/content/pages");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save page");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="max-w-3xl space-y-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="slug" label="Slug (URL: /pages/…)">
          <Input
            id="slug"
            required
            disabled={!!form.id}
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })}
            placeholder="e.g. shipping"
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
            <option value="draft">Draft (shows a notice until confirmed)</option>
            <option value="published">Published</option>
          </select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="title" label="Title">
          <Input
            id="title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </Field>
        <Field id="eyebrow" label="Eyebrow (small label above the title)">
          <Input
            id="eyebrow"
            required
            value={form.eyebrow}
            onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
          />
        </Field>
      </div>
      <Field id="intro" label="Intro (shown under the title)">
        <Textarea
          id="intro"
          required
          rows={2}
          value={form.intro}
          onChange={(e) => setForm({ ...form, intro: e.target.value })}
        />
      </Field>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-ink text-sm font-medium">Sections</p>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setForm((f) => ({ ...f, sections: [...f.sections, emptySection()] }))}
          >
            Add section
          </Button>
        </div>
        {form.sections.map((s, i) => (
          <div key={i} className="border-line bg-surface space-y-3 rounded-lg border p-4">
            <div className="flex items-center justify-between gap-3">
              <Input
                aria-label="Section heading (optional)"
                placeholder="Section heading (optional)"
                value={s.heading}
                onChange={(e) => updateSection(i, { heading: e.target.value })}
              />
              {form.sections.length > 1 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      sections: f.sections.filter((_, j) => j !== i),
                    }))
                  }
                >
                  Remove
                </Button>
              ) : null}
            </div>
            <Field id={`section-${i}-paragraphs`} label="Paragraphs (one per line)">
              <Textarea
                id={`section-${i}-paragraphs`}
                rows={4}
                value={s.paragraphs}
                onChange={(e) => updateSection(i, { paragraphs: e.target.value })}
              />
            </Field>
            <Field id={`section-${i}-bullets`} label="Bullet points (optional, one per line)">
              <Textarea
                id={`section-${i}-bullets`}
                rows={3}
                value={s.bullets}
                onChange={(e) => updateSection(i, { bullets: e.target.value })}
              />
            </Field>
          </div>
        ))}
      </div>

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
        {form.id ? "Save page" : "Create page"}
      </Button>
    </form>
  );
}
