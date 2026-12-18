import { queryOf, route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { listCustomers } from "@/modules/admin/access.service";
import { requireApiStaff } from "@/modules/auth/api-guards";

export const GET = route(async (request) => {
  await requireApiStaff("customers.read");
  const q = queryOf(request);
  return ok(await listCustomers({ q: q.q, page: Math.max(1, Number(q.page) || 1) }));
});
