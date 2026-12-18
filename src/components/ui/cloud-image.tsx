"use client";

import Image, { type ImageProps } from "next/image";
import { cloudinaryLoader } from "@/lib/media/cloudinary-url";

/** next/image for a Cloudinary public ID or local `/images/...` photo. */
export function CloudImage(props: Omit<ImageProps, "loader">) {
  const srcStr = typeof props.src === "string" ? props.src : "";
  if (srcStr.startsWith("/")) {
    // eslint-disable-next-line jsx-a11y/alt-text
    return <Image {...props} unoptimized />;
  }
  // eslint-disable-next-line jsx-a11y/alt-text
  return <Image {...props} loader={cloudinaryLoader} />;
}
