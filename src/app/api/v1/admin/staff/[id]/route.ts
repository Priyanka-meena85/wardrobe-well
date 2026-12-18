import { z } from "zod";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import {
  resetStaffPassword,
  staffUpdateSchema,
  updateStaff,
} from "@/modules/admin/access.service";
import { recordAudit } from "@/modules/admin/audit.service";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { passwordSchema } from "@/modules/auth/schemas";

export const PATCH = route<RouteContext<"/api/v1/admin/staff/[id]">>(
  async (request, ctx) => {
    const actor = await requireApiStaff("staff.manage");
    const { id } = await ctx.params;
    const input = staffUpdateSchema.parse(await readJson(request));
    await updateStaff(actor, id, input);
    await recordAudit({
      actor,
      action: "staff.update",
      entityType: "user",
      entityId: id,
      summary: "Changed a staff account",
      meta: { ...input },
    });
    return ok(null, "Staff account updated");
  },
);

/** Set a new password for a colleague and sign them out everywhere. */
export const PUT = route<RouteContext<"/api/v1/admin/staff/[id]">>(
  async (request, ctx) => {
    const actor = await requireApiStaff("staff.manage");
    const { id } = await ctx.params;
    const { password } = z
      .object({ password: passwordSchema })
      .parse(await readJson(request));
    await resetStaffPassword(actor, id, password);
    await recordAudit({
      actor,
      action: "staff.password_reset",
      entityType: "user",
      entityId: id,
      summary: "Reset a staff password",
    });
    return ok(null, "Password reset. They have been signed out");
  },
);
