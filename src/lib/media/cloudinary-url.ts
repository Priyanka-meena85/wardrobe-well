/**
 * Delivery URLs and the next/image loader. Browser-safe: uses only the public
 * cloud name, never the API secret.
 */
const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

/** Public IDs we accept: folder-style, no URL tricks. */
export const PUBLIC_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_\-/]{0,200}$/;

export function cloudinaryUrl(
  publicId: string,
  opts: {
    width?: number;
    height?: number;
    crop?: "fill" | "limit" | "fit";
    quality?: string;
  } = {},
): string | undefined {
  if (!cloudName || !PUBLIC_ID_PATTERN.test(publicId)) return undefined;
  const t = ["f_auto", `q_${opts.quality ?? "auto"}`];
  if (opts.width) t.push(`w_${Math.round(opts.width)}`);
  if (opts.height) t.push(`h_${Math.round(opts.height)}`);
  if (opts.width || opts.height) t.push(`c_${opts.crop ?? "limit"}`);
  return `https://res.cloudinary.com/${cloudName}/image/upload/${t.join(",")}/${publicId}`;
}

/** Use as `loader` on next/image when `src` is a Cloudinary public ID. */
export function cloudinaryLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}) {
  return (
    cloudinaryUrl(src, { width, quality: quality ? String(quality) : "auto" }) ??
    "/favicon.ico"
  );
}
