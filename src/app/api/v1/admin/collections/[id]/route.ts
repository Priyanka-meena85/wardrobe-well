import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { connectToDatabase } from "@/lib/db/mongoose";
import { CatalogueCollectionModel } from "@/models";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { toObjectId } from "@/modules/catalogue/catalogue.service";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  status: z.enum(["ACTIVE", "HIDDEN"]).optional(),
});

export const PATCH = route<RouteContext<"/api/v1/admin/collections/[id]">>(
  async (request, { params }) => {
    await requireApiStaff("catalogue.write");
    const { id } = await params;
    const data = patchSchema.parse(await readJson(request));
    await connectToDatabase();
    const updated = await CatalogueCollectionModel.findByIdAndUpdate(
      toObjectId(id),
      { $set: data },
      { returnDocument: "after" },
    ).lean();
    if (!updated) throw new AppError("NOT_FOUND", "Collection not found");
    return ok({ id }, "Collection updated");
  },
);

export const DELETE = route<RouteContext<"/api/v1/admin/collections/[id]">>(
  async (_request, { params }) => {
    await requireApiStaff("catalogue.write");
    const { id } = await params;
    await connectToDatabase();
    const res = await CatalogueCollectionModel.deleteOne({ _id: toObjectId(id) });
    if (res.deletedCount === 0) throw new AppError("NOT_FOUND", "Collection not found");
    return ok(null, "Collection deleted");
  },
);
