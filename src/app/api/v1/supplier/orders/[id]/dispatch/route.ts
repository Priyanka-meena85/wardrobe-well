import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { recordAudit } from "@/modules/admin/audit.service";
import { dispatchSchema, markDispatched } from "@/modules/admin/supplier-portal.service";
import { requireApiSupplier } from "@/modules/auth/api-guards";

export const POST = route<RouteContext<"/api/v1/supplier/orders/[id]/dispatch">>(
  async (request, ctx) => {
    const s = await requireApiSupplier();
    const { id } = await ctx.params;
    const input = dispatchSchema.parse(await readJson(request));
    const r = await markDispatched(s.supplierId, id, input);
    await recordAudit({
      actor: s,
      action: "po.dispatch",
      entityType: "purchaseOrder",
      entityId: id,
      summary: `Supplier dispatched ${r.poNumber}`,
      meta: { carrier: input.carrier, awb: input.awb },
    });
    return ok(r, "Marked as dispatched");
  },
);
