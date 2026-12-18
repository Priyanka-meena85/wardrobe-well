/**
 * Delivery URLs and the next/image loader. Browser-safe: uses only the public
 * cloud name, never the API secret. Supports local `/images/...` paths and
 * falls back to real local product photography when Cloudinary is not configured.
 */
const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

/** Public IDs we accept: folder-style, no URL tricks. */
export const PUBLIC_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_\-/]{0,200}$/;

const LOCAL_FALLBACKS = [
  "/images/products/cat-sarees.jpg",
  "/images/products/cat-lehengas.jpg",
  "/images/products/cat-anarkalis.jpg",
  "/images/products/cat-kurta-sets.jpg",
  "/images/products/cat-co-ord-sets.jpg",
  "/images/products/cat-festive-wear.jpg",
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
  if (
    lower.includes("saree") ||
    lower.includes("banarasi") ||
    lower.includes("kanjivaram")
  )
    return "/images/products/cat-sarees.jpg";
  if (lower.includes("lehenga") || lower.includes("bridal"))
    return "/images/products/cat-lehengas.jpg";
  if (lower.includes("anarkali") || lower.includes("gown"))
    return "/images/products/cat-anarkalis.jpg";
  if (lower.includes("kurta") || lower.includes("kurti") || lower.includes("chikankari"))
    return "/images/products/cat-kurta-sets.jpg";
  if (lower.includes("coord") || lower.includes("co-ord"))
    return "/images/products/cat-co-ord-sets.jpg";
  if (lower.includes("festive") || lower.includes("sharara") || lower.includes("salwar"))
    return "/images/products/cat-festive-wear.jpg";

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
