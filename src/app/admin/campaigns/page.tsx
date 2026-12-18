import type { Metadata } from "next";
import { Suspense } from "react";
import { CampaignManager } from "@/components/admin/campaign-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/modules/auth/dal";
import { listCampaigns } from "@/modules/notifications/marketing.service";

export const metadata: Metadata = { title: "Campaigns" };

async function Body() {
  await requireStaff("marketing.write", "/admin/campaigns");
  const { campaigns, subscribers } = await listCampaigns();
  return <CampaignManager campaigns={campaigns} subscribers={subscribers} />;
}

export default function Page() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Campaigns</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Body />
      </Suspense>
    </>
  );
}
