import type { Metadata } from "next";
import { Suspense } from "react";
import { JournalManager } from "@/components/admin/content/journal-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { JournalPostModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Journal" };

async function Content() {
  await requireStaff("content.write", "/admin/dashboard");
  await connectToDatabase();
  const rows = await JournalPostModel.find().sort({ createdAt: -1 }).lean();
  return (
    <JournalManager
      posts={rows.map((p) => ({
        id: String(p._id),
        slug: p.slug,
        title: p.title,
        category: p.category,
        status: p.status,
      }))}
    />
  );
}

export default function Page() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Journal</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}
