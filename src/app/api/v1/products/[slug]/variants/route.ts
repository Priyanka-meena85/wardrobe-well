import { AppError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { getPublishedProductBySlug } from "@/modules/catalogue/catalogue.service";

export const GET = route<RouteContext<"/api/v1/products/[slug]/variants">>(
  async (_req, { params }) => {
    const product = await getPublishedProductBySlug((await params).slug);
    if (!product) throw new AppError("NOT_FOUND", "Product not found");
    return ok(product.variants);
  },
);
