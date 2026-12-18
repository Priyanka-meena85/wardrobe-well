import { route } from "@/lib/api/handler";
import { created, ok, readJson } from "@/lib/api/response";
import { recordAudit } from "@/modules/admin/audit.service";
import { requireApiStaff } from "@/modules/auth/api-guards";
import {
  campaignSchema,
  createCampaign,
  listCampaigns,
} from "@/modules/notifications/marketing.service";

export const GET = route(async () => {
  await requireApiStaff("marketing.write");
  return ok(await listCampaigns());
});

export const POST = route(async (request) => {
  const actor = await requireApiStaff("marketing.write");
  const r = await createCampaign(campaignSchema.parse(await readJson(request)), actor.id);
  await recordAudit({
    actor,
    action: "campaign.create",
    entityType: "campaign",
    entityId: r.id,
  });
  return created(r, "Campaign saved as a draft");
});
