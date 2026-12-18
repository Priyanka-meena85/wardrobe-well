import { route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { listSupplierOrders } from "@/modules/admin/supplier-portal.service";
import { requireApiSupplier } from "@/modules/auth/api-guards";

export const GET = route(async () => {
  const s = await requireApiSupplier();
  return ok(await listSupplierOrders(s.supplierId));
});
