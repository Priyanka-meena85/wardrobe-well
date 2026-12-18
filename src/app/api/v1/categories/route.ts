import { ok } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { listActiveCategories } from "@/modules/catalogue/catalogue.service";

export const GET = route(async () => ok(await listActiveCategories()));
