import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { moderateReview } from "@/modules/catalogue/review.service";
import { moderationSchema } from "@/modules/catalogue/schemas";

export const POST = route<RouteContext<"/api/v1/admin/reviews/[id]/moderate">>(
  async (request, { params }) => {
    const staff = await requireApiStaff("catalogue.write");
    const { status } = moderationSchema.parse(await readJson(request));
    await moderateReview((await params).id, status, staff.id);
    return ok({ status }, `Review ${status.toLowerCase()}`);
  },
);
