import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { connectToDatabase } from "@/lib/db/mongoose";
import { HeroSlideModel } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { requireApiStaff } from "@/modules/auth/api-guards";

const ctaSchema = z.object({ label: z.string().trim().min(1).max(60), href: z.string().trim().min(1).max(300) });

const patchSchema = z.object({
  imagePublicId: z.string().trim().min(1).optional(),
  alt: z.string().trim().min(1).max(200).optional(),
  eyebrow: z.string().trim().max(80).optional(),
  title: z.string().trim().min(1).max(160).optional(),
  subtitle: z.string().trim().max(300).optional(),
  primaryCta: ctaSchema.nullable().optional(),
  secondaryCta: ctaSchema.nullable().optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

export const PATCH = route<RouteContext<"/api/v1/admin/content/hero-slides/[id]">>(
  async (request, { params }) => {
    await requireApiStaff("content.write");
    const { id } = await params;
    const data = patchSchema.parse(await readJson(request));
    await connectToDatabase();
    const { primaryCta, secondaryCta, ...rest } = data;
    const update: Record<string, unknown> = { ...rest };
    if (primaryCta === null) update.primaryCta = undefined;
    else if (primaryCta) update.primaryCta = primaryCta;
    if (secondaryCta === null) update.secondaryCta = undefined;
    else if (secondaryCta) update.secondaryCta = secondaryCta;
    const updated = await HeroSlideModel.findByIdAndUpdate(
      toObjectId(id),
      { $set: update },
      { returnDocument: "after" },
    ).lean();
    if (!updated) throw new AppError("NOT_FOUND", "Slide not found");
    return ok({ id }, "Slide updated");
  },
);

export const DELETE = route<RouteContext<"/api/v1/admin/content/hero-slides/[id]">>(
  async (_request, { params }) => {
    await requireApiStaff("content.write");
    const { id } = await params;
    await connectToDatabase();
    const res = await HeroSlideModel.deleteOne({ _id: toObjectId(id) });
    if (res.deletedCount === 0) throw new AppError("NOT_FOUND", "Slide not found");
    return ok(null, "Slide deleted");
  },
);
