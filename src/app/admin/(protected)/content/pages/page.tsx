import type { Metadata } from "next";
import { Suspense } from "react";
import { PagesManager } from "@/components/admin/content/pages-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { InfoPageModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Pages" };

async function Content() {
  await requireStaff("content.write", "/admin/dashboard");
  await connectToDatabase();
  const rows = await InfoPageModel.find().sort({ slug: 1 }).lean();
  return (
    <PagesManager
      pages={rows.map((p) => ({
        id: String(p._id),
        slug: p.slug,
        title: p.title,
        eyebrow: p.eyebrow,
        status: p.status,
      }))}
    />
  );
}

export default function Page() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Pages</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}
