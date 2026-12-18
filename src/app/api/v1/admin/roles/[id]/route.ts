import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { deleteRole, roleInputSchema, updateRole } from "@/modules/admin/access.service";
import { recordAudit } from "@/modules/admin/audit.service";
import { requireApiStaff } from "@/modules/auth/api-guards";

export const PUT = route<RouteContext<"/api/v1/admin/roles/[id]">>(
  async (request, ctx) => {
    const actor = await requireApiStaff("roles.manage");
    const { id } = await ctx.params;
    const { key: _key, ...input } = roleInputSchema.parse(await readJson(request));
    void _key;
    const r = await updateRole(actor, id, input);
    await recordAudit({
      actor,
      action: "role.update",
      entityType: "role",
      entityId: id,
      summary: `Changed role ${r.key}`,
      meta: { permissions: r.permissions },
    });
    return ok(r, "Role updated");
  },
);

export const DELETE = route<RouteContext<"/api/v1/admin/roles/[id]">>(
  async (_request, ctx) => {
    const actor = await requireApiStaff("roles.manage");
    const { id } = await ctx.params;
    await deleteRole(actor, id);
    await recordAudit({
      actor,
      action: "role.delete",
      entityType: "role",
      entityId: id,
      summary: "Deleted a role",
    });
    return ok(null, "Role deleted");
  },
);
