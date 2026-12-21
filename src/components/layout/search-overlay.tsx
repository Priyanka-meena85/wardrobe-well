"use client";

import { AnimatePresence, motion } from "motion/react";
import { Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { CloudImage } from "@/components/ui/cloud-image";
import { localProductFallback } from "@/lib/media/cloudinary-url";
import { formatINR } from "@/lib/money";
import type { ProductListItem } from "@/modules/catalogue/types";

const SUGGESTIONS = [
  "Chikankari kurti",
  "3-piece suit set",
  "Sharara set",
  "Anarkali",
  "Co-ord set",
  "Palazzo",
];

const RECENT_KEY = "ww_recent_searches";

export function SearchOverlay({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [results, setResults] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const term = q.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    const id = setTimeout(() => {
      setLoading(true);
      fetch(`/api/v1/products/search?q=${encodeURIComponent(term)}&limit=5`, {
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((b: { data?: { items?: ProductListItem[] } } | null) => {
          setResults(b?.data?.items ?? []);
        })
        .catch(() => undefined)
        .finally(() => setLoading(false));
    }, 220);
    return () => {
      clearTimeout(id);
      controller.abort();
    };
  }, [q, open]);

  function saveRecent(term: string) {
    try {
      const next = [
        term,
        ...recent.filter((x) => x.toLowerCase() !== term.toLowerCase()),
      ].slice(0, 5);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      setRecent(next);
    } catch {
      /* ignore */
    }
  }

  function go(term: string) {
    const t = term.trim();
    if (!t) return;
    saveRecent(t);
    setOpen(false);
    router.push(`/shop?q=${encodeURIComponent(t)}`);
  }

  function goAi(term: string) {
    const t = term.trim();
    if (t) saveRecent(t);
    setOpen(false);
    router.push(t ? `/stylist?q=${encodeURIComponent(t)}` : "/stylist");
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label="Search"
        aria-haspopup="dialog"
        className={className}
        onClick={() => {
          try {
            const saved = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
            if (Array.isArray(saved)) setRecent(saved.slice(0, 5));
          } catch {
            /* ignore */
          }
          setOpen(true);
        }}
      >
        <Search className="size-5" />
      </button>
      {mounted
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Search the collection"
                  className="bg-ivory/98 fixed inset-0 z-[60] overflow-y-auto backdrop-blur-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                >
            <motion.div
              className="container-page max-w-3xl pt-20 pb-16"
              initial={{ y: -24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -16, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <button
                type="button"
                aria-label="Close search"
                className="text-ink hover:text-wine absolute top-5 right-5 inline-flex size-11 items-center justify-center"
                onClick={() => setOpen(false)}
              >
                <X className="size-6" />
              </button>
              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  go(q);
                }}
              >
                <label htmlFor="site-search" className="eyebrow">
                  Search HOUSE OF D&apos;SEEHRA
                </label>
                <input
                  id="site-search"
                  ref={input}
                  value={q}
                  onChange={(e) => {
                    const val = e.target.value;
                    setQ(val);
                    if (val.trim().length < 2) {
                      setResults([]);
                      setLoading(false);
                    }
                  }}
                  maxLength={100}
                  autoComplete="off"
                  placeholder="Kurtis, co-ord sets, sharara, or ask a style question…"
                  className="font-display border-line text-ink placeholder:text-ink-muted/50 focus:border-wine mt-3 w-full border-b-2 bg-transparent py-3 text-2xl outline-none sm:text-4xl"
                />
              </form>

              {q.trim().length >= 2 ? (
                <div className="mt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="eyebrow">
                      {loading ? "Searching…" : `${results.length} quick match(es)`}
                    </p>
                    <button
                      type="button"
                      onClick={() => goAi(q)}
                      className="text-wine inline-flex items-center gap-1.5 text-sm underline underline-offset-4"
                    >
                      <Sparkles className="size-4" aria-hidden />
                      Try AI search for “{q.trim()}”
                    </button>
                  </div>
                  {results.length > 0 ? (
                    <ul className="divide-line border-line bg-surface mt-3 divide-y rounded-lg border">
                      {results.map((p) => (
                        <li key={p.id}>
                          <Link
                            href={`/products/${p.slug}`}
                            onClick={() => {
                              saveRecent(q.trim());
                              setOpen(false);
                            }}
                            className="hover:bg-ivory-dark flex items-center gap-4 p-3 transition-colors"
                          >
                            <div className="bg-ivory-dark relative h-14 w-11 shrink-0 overflow-hidden rounded">
                              <CloudImage
                                src={p.imagePublicId ?? localProductFallback(p.slug)}
                                alt={p.name}
                                fill
                                sizes="44px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-heading text-ink truncate text-base">
                                {p.name}
                              </p>
                              <p className="text-ink-muted text-xs">
                                {p.categoryLabel ?? "HOUSE OF D'SEEHRA"}
                              </p>
                            </div>
                            <span className="text-wine text-sm font-medium">
                              {formatINR(p.selling)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : !loading ? (
                    <p className="text-ink-muted mt-3 text-sm">
                      No exact keyword matches. Press Enter to view full search or try AI
                      styling above.
                    </p>
                  ) : null}
                </div>
              ) : null}

              {recent.length > 0 ? (
                <>
                  <div className="mt-8 flex items-center justify-between">
                    <p className="eyebrow">Recent searches</p>
                    <button
                      type="button"
                      onClick={() => {
                        localStorage.removeItem(RECENT_KEY);
                        setRecent([]);
                      }}
                      className="text-ink-muted hover:text-wine text-xs underline"
                    >
                      Clear
                    </button>
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {recent.map((r) => (
                      <li key={r}>
                        <button
                          type="button"
                          onClick={() => go(r)}
                          className="border-line bg-surface hover:border-wine hover:text-wine rounded-full border px-4 py-1.5 text-sm"
                        >
                          {r}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              <p className="eyebrow mt-8">Trending searches</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => go(s)}
                      className="border-line hover:border-wine hover:text-wine rounded-full border px-4 py-2 text-sm"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="text-ink-muted mt-8 text-sm">
                Looking for something specific like “burgundy wedding outfit under
                ₹5,000”?{" "}
                <Link
                  href="/stylist"
                  onClick={() => setOpen(false)}
                  className="text-wine underline"
                >
                  Ask our AI stylist
                </Link>
                .
              </p>
            </motion.div>
          </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
