import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { recordAudit } from "@/modules/admin/audit.service";
import { requireApiStaff } from "@/modules/auth/api-guards";
import {
  approveReturn,
  receiveReturn,
  rejectReturn,
} from "@/modules/orders/returns.service";
import { returnDecisionSchema } from "@/modules/orders/schemas";
import { AppError } from "@/lib/api/errors";

export const POST = route<RouteContext<"/api/v1/admin/returns/[id]">>(
  async (request, ctx) => {
    const staff = await requireApiStaff("orders.write");
    const { id } = await ctx.params;
    const body = returnDecisionSchema.parse(await readJson(request));
    if (body.action === "approve") await approveReturn(id, body.note);
    else if (body.action === "reject") {
      if (!body.note)
        throw new AppError(
          "VALIDATION_ERROR",
          "Tell the customer why the return was rejected",
        );
      await rejectReturn(id, body.note);
    } else {
      const r = await receiveReturn(id, { restock: !!body.restock }, staff.id);
      await recordAudit({
        actor: staff,
        action: "return.receive",
        entityType: "return",
        entityId: id,
        summary: `Return received, refund ${r.refundAmount}`,
        meta: { restock: !!body.restock },
      });
      return ok({ status: r.status, refundAmount: r.refundAmount }, "Return received");
    }
    await recordAudit({
      actor: staff,
      action: `return.${body.action}`,
      entityType: "return",
      entityId: id,
      summary: `Return ${body.action}d`,
    });
    return ok(null, "Return updated");
  },
);
