import { route } from "@/lib/api/handler";
import { created, ok, readJson } from "@/lib/api/response";
import {
  createStaff,
  listStaff,
  staffCreateSchema,
} from "@/modules/admin/access.service";
import { recordAudit } from "@/modules/admin/audit.service";
import { requireApiStaff } from "@/modules/auth/api-guards";

export const GET = route(async () => {
  await requireApiStaff("staff.manage");
  return ok(await listStaff());
});

export const POST = route(async (request) => {
  const actor = await requireApiStaff("staff.manage");
  const input = staffCreateSchema.parse(await readJson(request));
  const r = await createStaff(actor, input);
  await recordAudit({
    actor,
    action: "staff.create",
    entityType: "user",
    entityId: r.id,
    summary: `Created staff account ${r.email}`,
    meta: { roleIds: input.roleIds },
  });
  return created(r, "Staff account created");
});
