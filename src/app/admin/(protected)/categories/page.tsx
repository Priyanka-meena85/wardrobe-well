import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoriesManager } from "@/components/admin/categories-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { CatalogueCollectionModel, CategoryModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";
import { hasPermission } from "@/modules/auth/permissions";

export const metadata: Metadata = { title: "Categories & Collections" };

async function Content() {
  const staff = await requireStaff("catalogue.read", "/admin/categories");
  await connectToDatabase();
  const [cats, cols] = await Promise.all([
    CategoryModel.find().sort({ sortOrder: 1, name: 1 }).lean(),
    CatalogueCollectionModel.find().sort({ sortOrder: 1, name: 1 }).lean(),
  ]);
  return (
    <CategoriesManager
      canWrite={hasPermission(staff.permissions, "catalogue.write")}
      categories={cats.map((c) => ({
        id: String(c._id),
        name: c.name,
        slug: c.slug,
        parentId: c.parentId ? String(c.parentId) : null,
        sortOrder: c.sortOrder ?? 0,
        status: c.status,
      }))}
      collections={cols.map((c) => ({
        id: String(c._id),
        name: c.name,
        slug: c.slug,
        sortOrder: c.sortOrder ?? 0,
        status: c.status,
        productCount: c.productIds?.length ?? 0,
      }))}
    />
  );
}

export default function CategoriesPage() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">
        Categories &amp; Collections
      </h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}
