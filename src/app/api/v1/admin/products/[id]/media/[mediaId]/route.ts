import { ok } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { removeMedia } from "@/modules/catalogue/catalogue-admin.service";

export const DELETE = route<RouteContext<"/api/v1/admin/products/[id]/media/[mediaId]">>(
  async (_req, { params }) => {
    await requireApiStaff("catalogue.write");
    const { id, mediaId } = await params;
    await removeMedia(id, mediaId);
    return ok(null, "Image removed");
  },
);
