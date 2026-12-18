import { z } from "zod";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { getCustomer, setCustomerBlocked } from "@/modules/admin/access.service";
import { recordAudit } from "@/modules/admin/audit.service";
import { requireApiStaff } from "@/modules/auth/api-guards";

export const GET = route<RouteContext<"/api/v1/admin/customers/[id]">>(
  async (_request, ctx) => {
    await requireApiStaff("customers.read");
    const { id } = await ctx.params;
    return ok(await getCustomer(id));
  },
);

export const POST = route<RouteContext<"/api/v1/admin/customers/[id]">>(
  async (request, ctx) => {
    const actor = await requireApiStaff("customers.write");
    const { id } = await ctx.params;
    const { blocked, reason } = z
      .object({ blocked: z.boolean(), reason: z.string().trim().max(300).optional() })
      .parse(await readJson(request));
    await setCustomerBlocked(id, blocked, reason);
    await recordAudit({
      actor,
      action: blocked ? "customer.block" : "customer.unblock",
      entityType: "user",
      entityId: id,
      summary: blocked
        ? `Blocked a customer${reason ? `: ${reason}` : ""}`
        : "Unblocked a customer",
    });
    return ok(null, blocked ? "Customer blocked and signed out" : "Customer unblocked");
  },
);
