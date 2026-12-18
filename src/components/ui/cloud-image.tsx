"use client";

import Image, { type ImageProps } from "next/image";
import { cloudinaryLoader } from "@/lib/media/cloudinary-url";

/** next/image for a Cloudinary public ID: f_auto, q_auto and responsive widths. */
export function CloudImage(props: Omit<ImageProps, "loader">) {
  // alt is a required prop of ImageProps, so callers always supply it.
  // eslint-disable-next-line jsx-a11y/alt-text
  return <Image {...props} loader={cloudinaryLoader} />;
}
