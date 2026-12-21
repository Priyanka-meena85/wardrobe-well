import type { Metadata } from "next";
import { Suspense } from "react";
import { ReviewsManager } from "@/components/admin/reviews-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { ProductModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";
import { hasPermission } from "@/modules/auth/permissions";
import { listPendingReviews } from "@/modules/catalogue/review.service";

export const metadata: Metadata = { title: "Reviews Moderation" };

async function Content() {
  const staff = await requireStaff("catalogue.read", "/admin/reviews");
  await connectToDatabase();
  const rows = await listPendingReviews();
  const products = await ProductModel.find(
    { _id: { $in: rows.map((r) => r.productId) } },
    { name: 1 },
  ).lean();
  const pMap = new Map(products.map((p) => [String(p._id), p.name]));

  return (
    <ReviewsManager
      canWrite={hasPermission(staff.permissions, "catalogue.write")}
      reviews={rows.map((r) => ({
        id: r.id,
        productName: pMap.get(r.productId) ?? "Product",
        authorName: r.authorName,
        rating: r.rating,
        title: r.title,
        body: r.body,
        verifiedPurchase: r.verifiedPurchase,
        createdAt: r.createdAt,
      }))}
    />
  );
}

export default function ReviewsPage() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Reviews Moderation</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}
