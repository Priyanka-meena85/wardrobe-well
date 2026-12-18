import { ok } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { listActiveCollections } from "@/modules/catalogue/catalogue.service";

export const GET = route(async () => ok(await listActiveCollections()));
