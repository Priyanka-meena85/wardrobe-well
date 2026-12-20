import { z } from "zod";
import { route } from "@/lib/api/handler";
import { created, ok, readJson } from "@/lib/api/response";
import { connectToDatabase } from "@/lib/db/mongoose";
import { HeroSlideModel } from "@/models";
import { requireApiStaff } from "@/modules/auth/api-guards";

const ctaSchema = z.object({ label: z.string().trim().min(1).max(60), href: z.string().trim().min(1).max(300) });

const slideSchema = z.object({
  imagePublicId: z.string().trim().min(1),
  alt: z.string().trim().min(1).max(200),
  eyebrow: z.string().trim().max(80).optional(),
  title: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().max(300).optional(),
  primaryCta: ctaSchema.optional(),
  secondaryCta: ctaSchema.optional(),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const GET = route(async () => {
  await requireApiStaff("content.write");
  await connectToDatabase();
  const rows = await HeroSlideModel.find().sort({ sortOrder: 1 }).lean();
  return ok(
    rows.map((s) => ({
      id: String(s._id),
      imagePublicId: s.imagePublicId,
      alt: s.alt,
      eyebrow: s.eyebrow ?? "",
      title: s.title,
      subtitle: s.subtitle ?? "",
      primaryCta: s.primaryCta ?? null,
      secondaryCta: s.secondaryCta ?? null,
      sortOrder: s.sortOrder ?? 0,
      status: s.status,
    })),
  );
});

export const POST = route(async (request) => {
  await requireApiStaff("content.write");
  const data = slideSchema.parse(await readJson(request));
  await connectToDatabase();
  const doc = await HeroSlideModel.create(data);
  return created({ id: String(doc._id) }, "Slide created");
});
