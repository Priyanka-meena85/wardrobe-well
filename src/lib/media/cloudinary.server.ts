import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { AppError } from "@/lib/api/errors";
import { getServerEnv } from "@/config/env";

/** Everything product-related lives under this folder; admin uploads are signed into it. */
export const PRODUCT_MEDIA_FOLDER = "wardrobewell/products";
/** Hero banners, page imagery and other CMS uploads live here. */
export const CONTENT_MEDIA_FOLDER = "wardrobewell/content";
export const ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp", "avif"];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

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
  // Signed, so a tampered client cannot upload PDFs, SVGs (script carriers), executables or video.
  const params = {
    timestamp,
    folder: PRODUCT_MEDIA_FOLDER,
    allowed_formats: ALLOWED_FORMATS.join(","),
  };
  const signature = cloudinary.utils.api_sign_request(params, apiSecret);
  return {
    cloudName,
    apiKey,
    timestamp,
    folder: PRODUCT_MEDIA_FOLDER,
    allowedFormats: params.allowed_formats,
    signature,
  };
}

/** A public ID is only accepted for a product if it sits in the product folder. */
export function isProductMediaId(publicId: string) {
  return publicId.startsWith(`${PRODUCT_MEDIA_FOLDER}/`);
}

/** Signed upload for CMS imagery (hero banners, page media), pinned to its own folder. */
export function signContentUpload() {
  const { apiKey, apiSecret, cloudName } = parse();
  const timestamp = Math.round(Date.now() / 1000);
  const params = {
    timestamp,
    folder: CONTENT_MEDIA_FOLDER,
    allowed_formats: ALLOWED_FORMATS.join(","),
  };
  const signature = cloudinary.utils.api_sign_request(params, apiSecret);
  return {
    cloudName,
    apiKey,
    timestamp,
    folder: CONTENT_MEDIA_FOLDER,
    allowedFormats: params.allowed_formats,
    signature,
  };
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

/**
 * Never trust the browser's word that an upload was a safe image: ask Cloudinary what it actually
 * stored. Cloudinary decodes and re-encodes images on delivery, which strips payloads hidden in
 * metadata, and this check rejects (and deletes) anything that is not a small raster image.
 * Skipped only when Cloudinary is not configured, in which case no upload can exist anyway.
 * Note: this is not antivirus. Add a malware-scan add-on if non-admins ever upload files.
 */
export async function verifyUploadedImage(publicId: string) {
  if (!getServerEnv().CLOUDINARY_URL) return;
  const { apiKey, apiSecret, cloudName } = parse();
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  let info: { resource_type?: string; format?: string; bytes?: number };
  try {
    info = await cloudinary.api.resource(publicId, { resource_type: "image" });
  } catch {
    throw new AppError("VALIDATION_ERROR", "That upload could not be found");
  }
  const bad =
    info.resource_type !== "image" ||
    !ALLOWED_FORMATS.includes(String(info.format).toLowerCase()) ||
    (info.bytes ?? 0) > MAX_IMAGE_BYTES;
  if (bad) {
    await cloudinary.uploader
      .destroy(publicId, { invalidate: true })
      .catch(() => undefined);
    throw new AppError(
      "VALIDATION_ERROR",
      "Only JPG, PNG, WebP or AVIF images up to 10 MB are allowed",
    );
  }
}
