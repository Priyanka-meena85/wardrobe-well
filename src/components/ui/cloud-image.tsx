"use client";

import Image, { type ImageProps } from "next/image";
import { cloudinaryLoader } from "@/lib/media/cloudinary-url";

/** next/image for a Cloudinary public ID or local `/images/...` photo. */
export function CloudImage(props: Omit<ImageProps, "loader">) {
  const srcStr = typeof props.src === "string" ? props.src : "";
  if (srcStr.startsWith("/")) {
    // Next's built-in optimizer handles local /public paths natively: resized,
    // auto-negotiated WebP/AVIF, no loader override needed.
    // eslint-disable-next-line jsx-a11y/alt-text
    return <Image {...props} />;
  }
  // eslint-disable-next-line jsx-a11y/alt-text
  return <Image {...props} loader={cloudinaryLoader} />;
}
