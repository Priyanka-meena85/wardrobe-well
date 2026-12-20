"use client";

import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CloudImage } from "@/components/ui/cloud-image";
import { Field, Input, Textarea } from "@/components/ui/field";
import { apiFetch } from "@/lib/api/client";
import { toast } from "@/stores/toast-store";

type Slide = {
  id: string;
  imagePublicId: string;
  alt: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  sortOrder: number;
  status: string;
};

type Sig = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
};
const MAX_BYTES = 10 * 1024 * 1024;

const blank = (sortOrder: number): Omit<Slide, "id"> => ({
  imagePublicId: "",
  alt: "",
  eyebrow: "",
  title: "",
  subtitle: "",
  primaryCtaLabel: "Explore Collection",
  primaryCtaHref: "/shop",
  secondaryCtaLabel: "",
  secondaryCtaHref: "",
  sortOrder,
  status: "active",
});

function SlideForm({
  value,
  onChange,
  onUpload,
  uploading,
}: {
  value: Omit<Slide, "id">;
  onChange: (v: Omit<Slide, "id">) => void;
  onUpload: (file: File) => void;
  uploading: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
      <div className="space-y-2">
        <div className="bg-ivory-dark relative aspect-[3/4] overflow-hidden rounded-md">
          {value.imagePublicId ? (
            <CloudImage
              src={value.imagePublicId}
              alt={value.alt || "Hero banner"}
              fill
              sizes="200px"
              className="object-cover"
            />
          ) : null}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={uploading}
          onClick={() => input.current?.click()}
          className="w-full"
        >
          <Upload className="size-4" /> {uploading ? "Uploading…" : "Upload image"}
        </Button>
      </div>
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="eyebrow" label="Eyebrow">
            <Input
              id="eyebrow"
              value={value.eyebrow}
              onChange={(e) => onChange({ ...value, eyebrow: e.target.value })}
              placeholder="e.g. The Festive Edit"
            />
          </Field>
          <Field id="alt" label="Image description (alt text)">
            <Input
              id="alt"
              required
              value={value.alt}
              onChange={(e) => onChange({ ...value, alt: e.target.value })}
            />
          </Field>
        </div>
        <Field id="title" label="Title">
          <Input
            id="title"
            required
            value={value.title}
            onChange={(e) => onChange({ ...value, title: e.target.value })}
          />
        </Field>
        <Field id="subtitle" label="Subtitle">
          <Textarea
            id="subtitle"
            rows={2}
            value={value.subtitle}
            onChange={(e) => onChange({ ...value, subtitle: e.target.value })}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="primary-label" label="Primary button label">
            <Input
              id="primary-label"
              value={value.primaryCtaLabel}
              onChange={(e) => onChange({ ...value, primaryCtaLabel: e.target.value })}
            />
          </Field>
          <Field id="primary-href" label="Primary button link">
            <Input
              id="primary-href"
              value={value.primaryCtaHref}
              onChange={(e) => onChange({ ...value, primaryCtaHref: e.target.value })}
            />
          </Field>
          <Field id="secondary-label" label="Secondary button label (optional)">
            <Input
              id="secondary-label"
              value={value.secondaryCtaLabel}
              onChange={(e) => onChange({ ...value, secondaryCtaLabel: e.target.value })}
            />
          </Field>
          <Field id="secondary-href" label="Secondary button link">
            <Input
              id="secondary-href"
              value={value.secondaryCtaHref}
              onChange={(e) => onChange({ ...value, secondaryCtaHref: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="sort" label="Sort order">
            <Input
              id="sort"
              inputMode="numeric"
              value={String(value.sortOrder)}
              onChange={(e) =>
                onChange({ ...value, sortOrder: Number(e.target.value.replace(/\D/g, "")) || 0 })
              }
            />
          </Field>
          <Field id="status" label="Status">
            <select
              id="status"
              className="border-line bg-surface h-11 w-full rounded-md border px-3 text-sm"
              value={value.status}
              onChange={(e) => onChange({ ...value, status: e.target.value })}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive (hidden)</option>
            </select>
          </Field>
        </div>
      </div>
    </div>
  );
}

function toPayload(v: Omit<Slide, "id">) {
  return {
    imagePublicId: v.imagePublicId,
    alt: v.alt,
    eyebrow: v.eyebrow || undefined,
    title: v.title,
    subtitle: v.subtitle || undefined,
    primaryCta:
      v.primaryCtaLabel && v.primaryCtaHref
        ? { label: v.primaryCtaLabel, href: v.primaryCtaHref }
        : undefined,
    secondaryCta:
      v.secondaryCtaLabel && v.secondaryCtaHref
        ? { label: v.secondaryCtaLabel, href: v.secondaryCtaHref }
        : undefined,
    sortOrder: v.sortOrder,
    status: v.status,
  };
}

export function HeroSlidesManager({ slides }: { slides: Slide[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Omit<Slide, "id">>>({});
  const [adding, setAdding] = useState(false);
  const [newSlide, setNewSlide] = useState(() => blank(slides.length));
  const [uploading, setUploading] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function upload(file: File, apply: (publicId: string) => void, key: string) {
    if (!file.type.startsWith("image/")) {
      toast.error("That file is not an image");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Image is larger than 10 MB");
      return;
    }
    setUploading(key);
    try {
      const sig = await apiFetch<Sig>("/api/v1/admin/content/media/sign", { method: "POST" });
      const form = new FormData();
      form.set("file", file);
      form.set("api_key", sig.apiKey);
      form.set("timestamp", String(sig.timestamp));
      form.set("folder", sig.folder);
      form.set("allowed_formats", sig.allowedFormats);
      form.set("signature", sig.signature);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, {
        method: "POST",
        body: form,
      });
      const up = await res.json();
      if (!res.ok) throw new Error(up?.error?.message ?? "Upload failed");
      apply(up.public_id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  }

  function draftFor(s: Slide): Omit<Slide, "id"> {
    return (
      drafts[s.id] ?? {
        imagePublicId: s.imagePublicId,
        alt: s.alt,
        eyebrow: s.eyebrow,
        title: s.title,
        subtitle: s.subtitle,
        primaryCtaLabel: s.primaryCtaLabel,
        primaryCtaHref: s.primaryCtaHref,
        secondaryCtaLabel: s.secondaryCtaLabel,
        secondaryCtaHref: s.secondaryCtaHref,
        sortOrder: s.sortOrder,
        status: s.status,
      }
    );
  }

  async function saveExisting(id: string) {
    const draft = drafts[id];
    if (!draft) {
      setEditing(null);
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/api/v1/admin/content/hero-slides/${id}`, {
        method: "PATCH",
        json: toPayload(draft),
      });
      toast.success("Slide saved");
      setEditing(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save slide");
    } finally {
      setBusy(false);
    }
  }

  async function createSlide() {
    if (!newSlide.imagePublicId) {
      toast.error("Upload an image first");
      return;
    }
    setBusy(true);
    try {
      await apiFetch("/api/v1/admin/content/hero-slides", {
        method: "POST",
        json: toPayload(newSlide),
      });
      toast.success("Slide created");
      setAdding(false);
      setNewSlide(blank(slides.length + 1));
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create slide");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this hero banner?")) return;
    setBusy(true);
    try {
      await apiFetch(`/api/v1/admin/content/hero-slides/${id}`, { method: "DELETE" });
      toast.success("Slide deleted");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete slide");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setAdding((a) => !a)}>
          {adding ? "Cancel" : "New banner"}
        </Button>
      </div>
      {adding ? (
        <div className="border-line bg-surface space-y-4 rounded-lg border p-4">
          <SlideForm
            value={newSlide}
            onChange={setNewSlide}
            uploading={uploading === "new"}
            onUpload={(file) => upload(file, (id) => setNewSlide((s) => ({ ...s, imagePublicId: id })), "new")}
          />
          <Button size="sm" disabled={busy} onClick={createSlide}>
            Create banner
          </Button>
        </div>
      ) : null}

      <ul className="space-y-4">
        {slides.map((s) => (
          <li key={s.id} className="border-line bg-surface rounded-lg border p-4">
            {editing === s.id ? (
              <div className="space-y-4">
                <SlideForm
                  value={draftFor(s)}
                  onChange={(v) => setDrafts((d) => ({ ...d, [s.id]: v }))}
                  uploading={uploading === s.id}
                  onUpload={(file) =>
                    upload(
                      file,
                      (id) =>
                        setDrafts((d) => ({ ...d, [s.id]: { ...draftFor(s), imagePublicId: id } })),
                      s.id,
                    )
                  }
                />
                <div className="flex gap-2">
                  <Button size="sm" disabled={busy} onClick={() => saveExisting(s.id)}>
                    Save
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="bg-ivory-dark relative size-16 overflow-hidden rounded-md">
                    <CloudImage
                      src={s.imagePublicId}
                      alt={s.alt}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-medium">{s.title}</p>
                    <p className="text-ink-muted text-xs">
                      {s.eyebrow} · Order: {s.sortOrder}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={s.status === "active" ? "success" : "neutral"}>{s.status}</Badge>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(s.id)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => remove(s.id)}>
                    Delete
                  </Button>
                </div>
              </div>
            )}
          </li>
        ))}
        {slides.length === 0 ? (
          <li className="text-ink-muted border-line bg-surface rounded-lg border p-6 text-center text-sm">
            No hero banners yet. The homepage hero will be hidden until you add one.
          </li>
        ) : null}
      </ul>
    </div>
  );
}
