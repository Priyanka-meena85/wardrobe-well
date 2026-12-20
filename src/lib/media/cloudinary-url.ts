/**
 * Delivery URLs and the next/image loader. Browser-safe: uses only the public
 * cloud name, never the API secret. Supports local `/images/...` paths and
 * falls back to real local product photography when Cloudinary is not configured.
 */
const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

/** Public IDs we accept: folder-style, no URL tricks. */
export const PUBLIC_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_\-/]{0,200}$/;

const LOCAL_FALLBACKS = [
  "/images/products/cat-3-piece-suit-sets.jpg",
  "/images/products/cat-2-piece-suit-sets.jpg",
  "/images/products/cat-ethnic-coord-sets.jpg",
  "/images/products/cat-kurtis-tunics.jpg",
  "/images/products/cat-bottom-wear.jpg",
  "/images/products/cat-festive-occasion-wear.jpg",
  "/images/products/cat-fusion-ethnic-wear.jpg",
  "/images/products/cat-dupattas.jpg",
  "/images/products/occasion-wedding-guest.jpg",
  "/images/products/occasion-festive.jpg",
  "/images/products/occasion-everyday.jpg",
  "/images/products/occasion-party.jpg",
  "/images/products/occasion-wedding.jpg",
  "/images/products/social-a.jpg",
  "/images/products/social-b.jpg",
  "/images/products/social-c.jpg",
  "/images/products/social-d.jpg",
  "/images/products/social-e.jpg",
  "/images/products/social-f.jpg",
] as const;

export function localProductFallback(key: string): string {
  const lower = key.toLowerCase();
  if (lower.includes("dupatta"))
    return "/images/products/cat-dupattas.jpg";
  if (lower.includes("bottom") || lower.includes("palazzo") || lower.includes("pant"))
    return "/images/products/cat-bottom-wear.jpg";
  if (lower.includes("kurti") || lower.includes("tunic"))
    return "/images/products/cat-kurtis-tunics.jpg";
  if (lower.includes("coord") || lower.includes("co-ord"))
    return "/images/products/cat-ethnic-coord-sets.jpg";
  if (lower.includes("fusion") || lower.includes("indo-western") || lower.includes("jacket"))
    return "/images/products/cat-fusion-ethnic-wear.jpg";
  if (lower.includes("anarkali") || lower.includes("festive") || lower.includes("sharara"))
    return "/images/products/cat-festive-occasion-wear.jpg";
  if (lower.includes("3-piece") || lower.includes("salwar"))
    return "/images/products/cat-3-piece-suit-sets.jpg";
  if (lower.includes("kurta"))
    return "/images/products/cat-2-piece-suit-sets.jpg";

  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return LOCAL_FALLBACKS[hash % LOCAL_FALLBACKS.length]!;
}

export function cloudinaryUrl(
  publicId: string,
  opts: {
    width?: number;
    height?: number;
    crop?: "fill" | "limit" | "fit";
    quality?: string;
  } = {},
): string | undefined {
  if (publicId.startsWith("/images/")) return publicId;
  if (!PUBLIC_ID_PATTERN.test(publicId)) return undefined;
  if (!cloudName) return localProductFallback(publicId);
  const t = ["f_auto", `q_${opts.quality ?? "auto"}`];
  if (opts.width) t.push(`w_${Math.round(opts.width)}`);
  if (opts.height) t.push(`h_${Math.round(opts.height)}`);
  if (opts.width || opts.height) t.push(`c_${opts.crop ?? "limit"}`);
  return `https://res.cloudinary.com/${cloudName}/image/upload/${t.join(",")}/${publicId}`;
}

/** Use as `loader` on next/image when `src` is a Cloudinary public ID or local asset. */
export function cloudinaryLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}) {
  if (src.startsWith("/images/")) return src;
  return (
    cloudinaryUrl(src, { width, quality: quality ? String(quality) : "auto" }) ??
    localProductFallback(src)
  );
}
