import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { route } from "@/lib/api/handler";
import { created, ok, readJson } from "@/lib/api/response";
import { connectToDatabase } from "@/lib/db/mongoose";
import { InfoPageModel } from "@/models";
import { SLUG_PATTERN } from "@/models/helpers";
import { requireApiStaff } from "@/modules/auth/api-guards";

const sectionSchema = z.object({
  heading: z.string().trim().max(160).optional(),
  paragraphs: z.array(z.string().trim().min(1)).default([]),
  bullets: z.array(z.string().trim().min(1)).optional(),
});

const pageSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(SLUG_PATTERN),
  title: z.string().trim().min(1).max(160),
  eyebrow: z.string().trim().min(1).max(80),
  intro: z.string().trim().min(1).max(400),
  sections: z.array(sectionSchema).default([]),
  status: z.enum(["published", "draft"]).default("draft"),
  seo: z.object({
    title: z.string().trim().max(70).optional(),
    description: z.string().trim().max(160).optional(),
  }),
});

export const GET = route(async () => {
  await requireApiStaff("content.write");
  await connectToDatabase();
  const rows = await InfoPageModel.find().sort({ slug: 1 }).lean();
  return ok(
    rows.map((p) => ({
      id: String(p._id),
      slug: p.slug,
      title: p.title,
      eyebrow: p.eyebrow,
      intro: p.intro,
      sections: p.sections,
      status: p.status,
      seo: p.seo,
    })),
  );
});

export const POST = route(async (request) => {
  await requireApiStaff("content.write");
  const data = pageSchema.parse(await readJson(request));
  await connectToDatabase();
  try {
    const doc = await InfoPageModel.create(data);
    return created({ id: String(doc._id) }, "Page created");
  } catch (e) {
    if ((e as { code?: number }).code === 11000) {
      throw new AppError("CONFLICT", "A page with that slug already exists");
    }
    throw e;
  }
});
