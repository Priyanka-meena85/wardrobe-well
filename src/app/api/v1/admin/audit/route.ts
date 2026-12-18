import { queryOf, route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { listAudit } from "@/modules/admin/audit.service";
import { requireApiStaff } from "@/modules/auth/api-guards";

export const GET = route(async (request) => {
  await requireApiStaff("audit.read");
  const q = queryOf(request);
  return ok(
    await listAudit({
      entityType: q.entityType,
      action: q.action,
      actor: q.actor,
      page: Math.max(1, Number(q.page) || 1),
    }),
  );
});
