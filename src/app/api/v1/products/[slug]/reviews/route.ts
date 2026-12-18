import { AppError } from "@/lib/api/errors";
import { created, ok, readJson } from "@/lib/api/response";
import { queryOf, route } from "@/lib/api/handler";
import { requireApiUser } from "@/modules/auth/api-guards";
import { getPublishedProductBySlug } from "@/modules/catalogue/catalogue.service";
import { listApprovedReviews, submitReview } from "@/modules/catalogue/review.service";
import { reviewInputSchema } from "@/modules/catalogue/schemas";

type Ctx = RouteContext<"/api/v1/products/[slug]/reviews">;

async function productId(slug: string) {
  const product = await getPublishedProductBySlug(slug);
  if (!product) throw new AppError("NOT_FOUND", "Product not found");
  return product.id;
}

export const GET = route<Ctx>(async (request, { params }) => {
  const page = Math.max(1, Number(queryOf(request).page) || 1);
  return ok(await listApprovedReviews(await productId((await params).slug), page));
});

export const POST = route<Ctx>(async (request, { params }) => {
  const user = await requireApiUser();
  const input = reviewInputSchema.parse(await readJson(request));
  const result = await submitReview(user, await productId((await params).slug), input);
  return created(result, "Thank you. Your review will appear once approved.");
});
