"use client";

import { Camera, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CloudImage } from "@/components/ui/cloud-image";
import { apiFetch } from "@/lib/api/client";
import type { ProductListItem } from "@/modules/catalogue/types";
import { toast } from "@/stores/toast-store";

type TryOnRecord = {
  id: string;
  productName: string;
  productSlug: string;
  at: string;
  note: string;
};

const HISTORY_KEY = "ww_tryon_history";

export function VirtualTryOn() {
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [generated, setGenerated] = useState<{
    mode: string;
    productName: string;
    productSlug: string;
    garmentUrl: string | null;
    note: string;
  } | null>(null);
  const [comparePct, setComparePct] = useState(55);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<TryOnRecord[]>([]);

  useEffect(() => {
    fetch("/api/v1/products?limit=16")
      .then((r) => (r.ok ? r.json() : null))
      .then((b: { data?: { items?: ProductListItem[] } } | null) => {
        const list = b?.data?.items ?? [];
        setProducts(list);
        if (list[0]) setSelectedSlug(list[0].slug);
      })
      .catch(() => undefined);

    const id = setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
        if (Array.isArray(saved)) setHistory(saved);
      } catch {
        /* ignore */
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  function onPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function deletePhoto() {
    setPhotoUrl(null);
    setGenerated(null);
    toast.success("Uploaded photo cleared from this session");
  }

  async function generate() {
    if (!photoUrl) {
      toast.error("Upload a photo first");
      return;
    }
    if (!consent) {
      toast.error("Please confirm photo privacy consent");
      return;
    }
    if (!selectedSlug) {
      toast.error("Choose an outfit to preview");
      return;
    }
    setBusy(true);
    try {
      const r = await apiFetch<{
        mode: string;
        productName: string;
        productSlug: string;
        garmentUrl: string | null;
        note: string;
      }>("/api/v1/try-on", {
        method: "POST",
        json: { productSlug: selectedSlug, consent: true },
      });
      setGenerated(r);
      const next = [
        {
          id: `${Date.now()}`,
          productName: r.productName,
          productSlug: r.productSlug,
          at: new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          note: r.note,
        },
        ...history,
      ].slice(0, 6);
      setHistory(next);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate preview");
    } finally {
      setBusy(false);
    }
  }

  const chosen = products.find((p) => p.slug === selectedSlug);

  return (
    <div className="space-y-10">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="border-line bg-surface space-y-5 rounded-lg border p-6">
          <h2 className="font-heading text-wine text-2xl">1. Upload your photo</h2>
          <p className="text-ink-muted text-sm">
            Use a well-lit front-facing photo. Your photo stays in your browser unless a
            connected try-on provider is enabled.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <label className="border-wine text-wine hover:bg-wine hover:text-ivory inline-flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors">
              <Camera className="size-4" aria-hidden />
              Choose photo
              <input
                type="file"
                accept="image/*"
                onChange={onPhotoChange}
                className="sr-only"
              />
            </label>
            {photoUrl ? (
              <Button type="button" variant="outline" size="sm" onClick={deletePhoto}>
                <Trash2 className="mr-1.5 size-3.5" aria-hidden />
                Delete uploaded photo
              </Button>
            ) : null}
          </div>

          <label className="border-line bg-ivory-dark/50 flex items-start gap-2.5 rounded-md border p-3 text-xs">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              <ShieldCheck className="text-wine mr-1 inline size-3.5" aria-hidden />I
              consent to previewing this image in my session and understand I can delete
              it at any time.
            </span>
          </label>

          <h2 className="font-heading text-wine pt-2 text-2xl">2. Select an outfit</h2>
          {products.length === 0 ? (
            <p className="text-ink-muted text-sm">
              No published products available yet. Seed or publish products in Admin to
              preview them here.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {products.slice(0, 9).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedSlug(p.slug)}
                  className={`rounded-md border p-2 text-left text-xs transition-colors ${
                    p.slug === selectedSlug
                      ? "border-wine bg-wine-50"
                      : "border-line hover:border-wine"
                  }`}
                >
                  <div className="bg-ivory-dark relative mb-1.5 aspect-[3/4] overflow-hidden rounded">
                    {p.imagePublicId ? (
                      <CloudImage
                        src={p.imagePublicId}
                        alt={p.name}
                        fill
                        sizes="120px"
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <p className="truncate font-medium" title={p.name}>
                    {p.name}
                  </p>
                </button>
              ))}
            </div>
          )}

          <Button
            type="button"
            size="lg"
            disabled={busy || !photoUrl || !consent || !selectedSlug}
            onClick={generate}
          >
            <Sparkles className="mr-2 size-4" aria-hidden />
            {busy ? "Preparing preview…" : "Generate try-on preview"}
          </Button>
        </div>

        <div className="border-line bg-surface space-y-4 rounded-lg border p-6">
          <h2 className="font-heading text-wine text-2xl">Try-On Preview</h2>
          {!photoUrl ? (
            <div className="border-line text-ink-muted flex aspect-[3/4] items-center justify-center rounded-lg border border-dashed text-sm">
              Upload a photo to see your preview here.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-ivory-dark relative aspect-[3/4] overflow-hidden rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl}
                  alt="Original uploaded photo"
                  className="size-full object-cover"
                />
                {busy ? (
                  <div
                    aria-live="polite"
                    className="bg-wine-deep/40 text-ivory absolute inset-0 flex flex-col items-center justify-center gap-2 backdrop-blur-sm"
                  >
                    <Sparkles className="size-6 animate-pulse" aria-hidden />
                    <p className="text-sm">Preparing your preview…</p>
                  </div>
                ) : null}
                {!busy && generated && (generated.garmentUrl || chosen?.imagePublicId) ? (
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - comparePct}% 0 0)` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoUrl}
                      alt="Try-on base"
                      className="size-full object-cover"
                    />
                    {generated.garmentUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={generated.garmentUrl}
                        alt={generated.productName}
                        className="absolute inset-x-6 top-16 h-[72%] w-[calc(100%-3rem)] rounded-md object-contain opacity-85 mix-blend-multiply"
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>

              {generated ? (
                <div className="space-y-3">
                  <label className="block text-xs">
                    <span className="text-ink-muted">
                      Compare original vs try-on ({comparePct}%)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={comparePct}
                      onChange={(e) => setComparePct(Number(e.target.value))}
                      className="mt-1 w-full"
                    />
                  </label>
                  <p className="text-ink-muted text-xs">{generated.note}</p>
                  <Link
                    href={`/products/${generated.productSlug}`}
                    className="text-wine inline-block text-sm underline"
                  >
                    Shop {generated.productName} →
                  </Link>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {history.length > 0 ? (
        <section className="border-line border-t pt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium">Try-on session history</h2>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem(HISTORY_KEY);
                setHistory([]);
              }}
              className="text-ink-muted hover:text-danger text-xs underline"
            >
              Clear history
            </button>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3">
            {history.map((h) => (
              <li
                key={h.id}
                className="border-line bg-surface rounded-md border p-3 text-xs"
              >
                <p className="font-medium">{h.productName}</p>
                <p className="text-ink-muted mt-0.5">{h.at}</p>
                <Link
                  href={`/products/${h.productSlug}`}
                  className="text-wine mt-1 inline-block underline"
                >
                  View outfit
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
