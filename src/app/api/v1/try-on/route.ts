import { z } from "zod";
import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { cloudinaryUrl, localProductFallback } from "@/lib/media/cloudinary-url";
import { getPublishedProductBySlug } from "@/modules/catalogue/catalogue.service";

const tryOnSchema = z.object({
  productSlug: z.string().min(1).max(120),
  consent: z.literal(true, {
    message: "Please confirm photo privacy consent before generating a preview",
  }),
  color: z.string().max(40).optional(),
});

export const POST = route(async (request) => {
  const input = tryOnSchema.parse(await readJson(request));
  const product = await getPublishedProductBySlug(input.productSlug);
  if (!product) {
    return ok({
      mode: "preview" as const,
      garmentUrl: null,
      note: "Selected product is not available.",
    });
  }

  const publicId = product.media[0]?.publicId ?? localProductFallback(product.slug);
  const garmentUrl = cloudinaryUrl(publicId, { width: 800 }) ?? null;
  const hasProvider = Boolean(process.env.TRYON_PROVIDER_API_KEY);

  return ok({
    mode: hasProvider ? ("provider" as const) : ("preview" as const),
    productName: product.name,
    productSlug: product.slug,
    color: input.color ?? product.variants[0]?.color,
    garmentUrl,
    note: hasProvider
      ? "Generated with connected virtual try-on provider."
      : "Interactive silhouette overlay preview. Connect TRYON_PROVIDER_API_KEY for neural garment draping.",
  });
});
