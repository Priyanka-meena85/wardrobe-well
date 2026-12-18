import { route } from "@/lib/api/handler";
import { created, ok, readJson } from "@/lib/api/response";
import { createRole, listRoles, roleInputSchema } from "@/modules/admin/access.service";
import { recordAudit } from "@/modules/admin/audit.service";
import { requireApiStaff } from "@/modules/auth/api-guards";

export const GET = route(async () => {
  await requireApiStaff("staff.manage");
  return ok(await listRoles());
});

export const POST = route(async (request) => {
  const actor = await requireApiStaff("roles.manage");
  const input = roleInputSchema.parse(await readJson(request));
  const r = await createRole(actor, input);
  await recordAudit({
    actor,
    action: "role.create",
    entityType: "role",
    entityId: r.id,
    summary: `Created role ${r.key}`,
    meta: { permissions: r.permissions },
  });
  return created(r, "Role created");
});
