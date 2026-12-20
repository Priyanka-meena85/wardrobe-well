import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { connectToDatabase } from "@/lib/db/mongoose";
import { InfoPageModel } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { requireApiStaff } from "@/modules/auth/api-guards";

const sectionSchema = z.object({
  heading: z.string().trim().max(160).optional(),
  paragraphs: z.array(z.string().trim().min(1)).default([]),
  bullets: z.array(z.string().trim().min(1)).optional(),
});

const patchSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  eyebrow: z.string().trim().min(1).max(80).optional(),
  intro: z.string().trim().min(1).max(400).optional(),
  sections: z.array(sectionSchema).optional(),
  status: z.enum(["published", "draft"]).optional(),
  seo: z
    .object({
      title: z.string().trim().max(70).optional(),
      description: z.string().trim().max(160).optional(),
    })
    .optional(),
});

export const PATCH = route<RouteContext<"/api/v1/admin/content/pages/[id]">>(
  async (request, { params }) => {
    await requireApiStaff("content.write");
    const { id } = await params;
    const data = patchSchema.parse(await readJson(request));
    await connectToDatabase();
    const updated = await InfoPageModel.findByIdAndUpdate(
      toObjectId(id),
      { $set: data },
      { returnDocument: "after" },
    ).lean();
    if (!updated) throw new AppError("NOT_FOUND", "Page not found");
    return ok({ id }, "Page updated");
  },
);

export const DELETE = route<RouteContext<"/api/v1/admin/content/pages/[id]">>(
  async (_request, { params }) => {
    await requireApiStaff("content.write");
    const { id } = await params;
    await connectToDatabase();
    const res = await InfoPageModel.deleteOne({ _id: toObjectId(id) });
    if (res.deletedCount === 0) throw new AppError("NOT_FOUND", "Page not found");
    return ok(null, "Page deleted");
  },
);
