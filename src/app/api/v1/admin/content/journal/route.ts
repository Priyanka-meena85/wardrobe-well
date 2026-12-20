import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { route } from "@/lib/api/handler";
import { created, ok, readJson } from "@/lib/api/response";
import { connectToDatabase } from "@/lib/db/mongoose";
import { JournalPostModel } from "@/models";
import { SLUG_PATTERN } from "@/models/helpers";
import { requireApiStaff } from "@/modules/auth/api-guards";

const postSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(SLUG_PATTERN),
  title: z.string().trim().min(1).max(160),
  excerpt: z.string().trim().min(1).max(300),
  category: z.string().trim().min(1).max(60),
  readMinutes: z.number().int().min(1).max(60),
  paragraphs: z.array(z.string().trim().min(1)).min(1),
  status: z.enum(["published", "draft"]).default("draft"),
  seo: z.object({
    title: z.string().trim().max(70).optional(),
    description: z.string().trim().max(160).optional(),
  }),
});

export const GET = route(async () => {
  await requireApiStaff("content.write");
  await connectToDatabase();
  const rows = await JournalPostModel.find().sort({ createdAt: -1 }).lean();
  return ok(
    rows.map((p) => ({
      id: String(p._id),
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      category: p.category,
      readMinutes: p.readMinutes,
      paragraphs: p.paragraphs,
      status: p.status,
      seo: p.seo,
    })),
  );
});

export const POST = route(async (request) => {
  await requireApiStaff("content.write");
  const data = postSchema.parse(await readJson(request));
  await connectToDatabase();
  try {
    const doc = await JournalPostModel.create(data);
    return created({ id: String(doc._id) }, "Journal post created");
  } catch (e) {
    if ((e as { code?: number }).code === 11000) {
      throw new AppError("CONFLICT", "A journal post with that slug already exists");
    }
    throw e;
  }
});
