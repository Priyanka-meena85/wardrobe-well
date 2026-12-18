import { AppError } from "@/lib/api/errors";
import { ok } from "@/lib/api/response";
import { queryOf, route } from "@/lib/api/handler";
import {
  listActiveCollections,
  listProducts,
} from "@/modules/catalogue/catalogue.service";
import { listQuerySchema } from "@/modules/catalogue/schemas";

export const GET = route<RouteContext<"/api/v1/collections/[slug]">>(
  async (request, { params }) => {
    const { slug } = await params;
    const collection = (await listActiveCollections()).find((c) => c.slug === slug);
    if (!collection) throw new AppError("NOT_FOUND", "Collection not found");
    const products = await listProducts(
      listQuerySchema.parse({ ...queryOf(request), collection: slug }),
    );
    return ok({ collection, products });
  },
);
