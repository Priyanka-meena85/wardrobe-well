import { z } from "zod";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import {
  adjustCustomerPoints,
  getCustomer,
  setCustomerBlocked,
  setCustomerTags,
} from "@/modules/admin/access.service";
import { recordAudit } from "@/modules/admin/audit.service";
import { requireApiStaff } from "@/modules/auth/api-guards";

export const GET = route<RouteContext<"/api/v1/admin/customers/[id]">>(
  async (_request, ctx) => {
    await requireApiStaff("customers.read");
    const { id } = await ctx.params;
    return ok(await getCustomer(id));
  },
);

const bodySchema = z
  .object({
    blocked: z.boolean().optional(),
    reason: z.string().trim().max(300).optional(),
    tags: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
    pointsAdjustment: z.number().int().refine((n) => n !== 0, "Must not be zero").optional(),
  })
  .refine(
    (d) => d.blocked !== undefined || d.tags !== undefined || d.pointsAdjustment !== undefined,
    "Nothing to update",
  );

export const POST = route<RouteContext<"/api/v1/admin/customers/[id]">>(
  async (request, ctx) => {
    const actor = await requireApiStaff("customers.write");
    const { id } = await ctx.params;
    const { blocked, reason, tags, pointsAdjustment } = bodySchema.parse(
      await readJson(request),
    );

    if (blocked !== undefined) {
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
    }
    if (tags !== undefined) {
      await setCustomerTags(id, tags);
      await recordAudit({
        actor,
        action: "customer.tags",
        entityType: "user",
        entityId: id,
        summary: `Set customer tags: ${tags.join(", ") || "(none)"}`,
      });
    }
    let newBalance: number | undefined;
    if (pointsAdjustment !== undefined) {
      newBalance = await adjustCustomerPoints(id, pointsAdjustment);
      await recordAudit({
        actor,
        action: "customer.points",
        entityType: "user",
        entityId: id,
        summary: `${pointsAdjustment > 0 ? "Added" : "Deducted"} ${Math.abs(pointsAdjustment)} loyalty points`,
      });
    }
    return ok(newBalance !== undefined ? { loyaltyPoints: newBalance } : null, "Updated");
  },
);
