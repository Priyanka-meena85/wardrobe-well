import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { AppError } from "@/lib/api/errors";
import { getServerEnv } from "@/config/env";

/** Everything product-related lives under this folder; admin uploads are signed into it. */
export const PRODUCT_MEDIA_FOLDER = "wardrobewell/products";

function parse() {
  const url = getServerEnv().CLOUDINARY_URL;
  if (!url) throw new AppError("INTERNAL_ERROR", "Media uploads are not configured");
  const m = /^cloudinary:\/\/(\d+):([^@:\s]+)@(.+)$/.exec(url);
  if (!m) throw new AppError("INTERNAL_ERROR", "Media uploads are misconfigured");
  return { apiKey: m[1]!, apiSecret: m[2]!, cloudName: m[3]! };
}

/**
 * Signed parameters for a direct browser upload. The secret never leaves the
 * server; the signature pins the folder so an uploader cannot write elsewhere.
 */
export function signProductUpload() {
  const { apiKey, apiSecret, cloudName } = parse();
  const timestamp = Math.round(Date.now() / 1000);
  const params = { timestamp, folder: PRODUCT_MEDIA_FOLDER };
  const signature = cloudinary.utils.api_sign_request(params, apiSecret);
  return { cloudName, apiKey, timestamp, folder: PRODUCT_MEDIA_FOLDER, signature };
}

/** A public ID is only accepted for a product if it sits in the product folder. */
export function isProductMediaId(publicId: string) {
  return publicId.startsWith(`${PRODUCT_MEDIA_FOLDER}/`);
}

export async function deleteMedia(publicId: string) {
  const { apiKey, apiSecret, cloudName } = parse();
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  await cloudinary.uploader.destroy(publicId, { invalidate: true });
}
