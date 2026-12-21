import type { Metadata } from "next";
import { Suspense } from "react";
import { HeroSlidesManager } from "@/components/admin/content/hero-slides-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { HeroSlideModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Hero banners" };

async function Content() {
  await requireStaff("content.write", "/admin/dashboard");
  await connectToDatabase();
  const rows = await HeroSlideModel.find().sort({ sortOrder: 1 }).lean();
  return (
    <HeroSlidesManager
      slides={rows.map((s) => ({
        id: String(s._id),
        imagePublicId: s.imagePublicId,
        alt: s.alt,
        eyebrow: s.eyebrow ?? "",
        title: s.title,
        subtitle: s.subtitle ?? "",
        primaryCtaLabel: s.primaryCta?.label ?? "",
        primaryCtaHref: s.primaryCta?.href ?? "",
        secondaryCtaLabel: s.secondaryCta?.label ?? "",
        secondaryCtaHref: s.secondaryCta?.href ?? "",
        sortOrder: s.sortOrder ?? 0,
        status: s.status,
      }))}
    />
  );
}

export default function Page() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Hero banners</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}
