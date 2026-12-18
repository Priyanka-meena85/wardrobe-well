import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { route } from "@/lib/api/handler";
import { created, ok, readJson } from "@/lib/api/response";
import { connectToDatabase } from "@/lib/db/mongoose";
import { CategoryModel } from "@/models";
import { SLUG_PATTERN } from "@/models/helpers";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { CATEGORY_STATUSES } from "@/modules/catalogue/constants";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { slugify } from "@/modules/catalogue/slug";

const categorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(SLUG_PATTERN).optional(),
  parentId: z
    .string()
    .regex(/^[a-f0-9]{24}$/i)
    .nullable()
    .optional(),
  description: z.string().trim().max(2000).optional(),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  status: z.enum(CATEGORY_STATUSES).default("ACTIVE"),
});

export const GET = route(async () => {
  await requireApiStaff("catalogue.read");
  await connectToDatabase();
  const rows = await CategoryModel.find().sort({ sortOrder: 1, name: 1 }).lean();
  return ok(
    rows.map((c) => ({
      id: String(c._id),
      name: c.name,
      slug: c.slug,
      parentId: c.parentId ? String(c.parentId) : null,
      description: c.description ?? "",
      sortOrder: c.sortOrder ?? 0,
      status: c.status,
    })),
  );
});

export const POST = route(async (request) => {
  await requireApiStaff("catalogue.write");
  const data = categorySchema.parse(await readJson(request));
  await connectToDatabase();
  const slug = data.slug ?? slugify(data.name);
  if (!slug) throw new AppError("VALIDATION_ERROR", "Could not derive category slug");
  try {
    const doc = await CategoryModel.create({
      name: data.name,
      slug,
      parentId: data.parentId ? toObjectId(data.parentId) : null,
      description: data.description,
      sortOrder: data.sortOrder,
      status: data.status,
    });
    return created({ id: String(doc._id), slug: doc.slug }, "Category created");
  } catch (e) {
    if ((e as { code?: number }).code === 11000) {
      throw new AppError("CONFLICT", "A category with that slug already exists");
    }
    throw e;
  }
});
