import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { connectToDatabase } from "@/lib/db/mongoose";
import { JournalPostModel } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { requireApiStaff } from "@/modules/auth/api-guards";

const patchSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  excerpt: z.string().trim().min(1).max(300).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  readMinutes: z.number().int().min(1).max(60).optional(),
  paragraphs: z.array(z.string().trim().min(1)).min(1).optional(),
  status: z.enum(["published", "draft"]).optional(),
  seo: z
    .object({
      title: z.string().trim().max(70).optional(),
      description: z.string().trim().max(160).optional(),
    })
    .optional(),
});

export const PATCH = route<RouteContext<"/api/v1/admin/content/journal/[id]">>(
  async (request, { params }) => {
    await requireApiStaff("content.write");
    const { id } = await params;
    const data = patchSchema.parse(await readJson(request));
    await connectToDatabase();
    const updated = await JournalPostModel.findByIdAndUpdate(
      toObjectId(id),
      { $set: data },
      { returnDocument: "after" },
    ).lean();
    if (!updated) throw new AppError("NOT_FOUND", "Journal post not found");
    return ok({ id }, "Journal post updated");
  },
);

export const DELETE = route<RouteContext<"/api/v1/admin/content/journal/[id]">>(
  async (_request, { params }) => {
    await requireApiStaff("content.write");
    const { id } = await params;
    await connectToDatabase();
    const res = await JournalPostModel.deleteOne({ _id: toObjectId(id) });
    if (res.deletedCount === 0) throw new AppError("NOT_FOUND", "Journal post not found");
    return ok(null, "Journal post deleted");
  },
);
