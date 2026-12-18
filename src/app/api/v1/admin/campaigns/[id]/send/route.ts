import { route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { recordAudit } from "@/modules/admin/audit.service";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { sendCampaign } from "@/modules/notifications/marketing.service";

export const POST = route<RouteContext<"/api/v1/admin/campaigns/[id]/send">>(
  async (_request, ctx) => {
    const actor = await requireApiStaff("marketing.write");
    const { id } = await ctx.params;
    const r = await sendCampaign(id);
    await recordAudit({
      actor,
      action: "campaign.send",
      entityType: "campaign",
      entityId: id,
      summary: `Queued for ${r.queued} subscriber(s)`,
    });
    return ok(r, `Queued for ${r.queued} subscriber(s)`);
  },
);
