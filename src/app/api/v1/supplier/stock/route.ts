import { ok, readJson } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiSupplier } from "@/modules/auth/api-guards";
import {
  listSupplierStock,
  updateSupplierStockBulk,
} from "@/modules/inventory/inventory-admin.service";
import { supplierStockUpdateSchema } from "@/modules/inventory/schemas";

export const GET = route(async () => {
  const s = await requireApiSupplier();
  return ok(await listSupplierStock(s.supplierId));
});

/** Bulk stock report by SKU. Only SKUs assigned to this supplier are accepted. */
export const PUT = route(async (request) => {
  const s = await requireApiSupplier();
  const { items } = supplierStockUpdateSchema.parse(await readJson(request));
  return ok(await updateSupplierStockBulk(s.supplierId, items, s.id));
});
