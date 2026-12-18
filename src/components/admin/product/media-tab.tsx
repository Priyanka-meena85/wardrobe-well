"use client";

import { ArrowLeft, ArrowRight, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CloudImage } from "@/components/ui/cloud-image";
import { apiFetch } from "@/lib/api/client";
import type { ProductDetail } from "@/modules/catalogue/types";
import { toast } from "@/stores/toast-store";

type Sig = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
};
const MAX_BYTES = 10 * 1024 * 1024;

export function MediaTab({
  product,
  onChanged,
}: {
  product: ProductDetail;
  onChanged: () => Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/"))
          throw new Error(`${file.name} is not an image`);
        if (file.size > MAX_BYTES) throw new Error(`${file.name} is larger than 10 MB`);
        // Fresh signature per file; the API secret never reaches the browser.
        const sig = await apiFetch<Sig>("/api/v1/admin/media/sign", { method: "POST" });
        const form = new FormData();
        form.set("file", file);
        form.set("api_key", sig.apiKey);
        form.set("timestamp", String(sig.timestamp));
        form.set("folder", sig.folder);
        form.set("allowed_formats", sig.allowedFormats);
        form.set("signature", sig.signature);
        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
          { method: "POST", body: form },
        );
        const up = await res.json();
        if (!res.ok) throw new Error(up?.error?.message ?? "Upload failed");
        await apiFetch(`/api/v1/admin/products/${product.id}/media`, {
          method: "POST",
          json: {
            publicId: up.public_id,
            width: up.width,
            height: up.height,
            alt: product.name,
          },
        });
      }
      await onChanged();
      toast.success("Uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function move(i: number, d: -1 | 1) {
    const ids = product.media.map((m) => m.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    await apiFetch(`/api/v1/admin/products/${product.id}/media`, {
      method: "PUT",
      json: { order: ids },
    });
    await onChanged();
  }

  async function remove(id: string) {
    if (!confirm("Remove this image? It will be deleted from Cloudinary.")) return;
    try {
      await apiFetch(`/api/v1/admin/products/${product.id}/media/${id}`, {
        method: "DELETE",
      });
      await onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          id="upload"
          onChange={(e) => upload(e.target.files)}
        />
        <Button type="button" onClick={() => input.current?.click()} disabled={busy}>
          <Upload className="size-4" /> {busy ? "Uploading…" : "Upload images"}
        </Button>
        <p className="text-ink-muted mt-2 text-sm">
          First image is the cover. Use front, back, close-up and model shots. Max 10 MB
          each.
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {product.media.map((m, i) => (
          <li key={m.id} className="space-y-2">
            <div className="bg-ivory-dark relative aspect-[3/4] overflow-hidden rounded-md">
              <CloudImage
                src={m.publicId}
                alt={m.alt}
                fill
                sizes="200px"
                className="object-cover"
              />
              {i === 0 ? (
                <span className="bg-wine text-ivory absolute top-2 left-2 rounded px-2 py-0.5 text-xs">
                  Cover
                </span>
              ) : null}
            </div>
            <div className="flex justify-between">
              <Button
                size="icon"
                variant="ghost"
                className="size-9"
                aria-label="Move earlier"
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                <ArrowLeft className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="size-9"
                aria-label="Delete image"
                onClick={() => remove(m.id)}
              >
                <Trash2 className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="size-9"
                aria-label="Move later"
                disabled={i === product.media.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
