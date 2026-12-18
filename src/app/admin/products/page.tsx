import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { CloudImage } from "@/components/ui/cloud-image";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/modules/auth/dal";
import { listAdminProducts } from "@/modules/catalogue/catalogue-admin.service";

export const metadata: Metadata = { title: "Products" };

async function ProductTable() {
  await requireStaff("catalogue.read", "/admin/products");
  const { items, total } = await listAdminProducts({});
  return (
    <>
      <p className="text-ink-muted text-sm">{total} products</p>
      <ul className="divide-line border-line bg-surface mt-4 divide-y rounded-lg border">
        {items.map((p) => (
          <li key={p.id}>
            <Link
              href={`/admin/products/${p.id}`}
              className="hover:bg-ivory-dark flex items-center gap-4 p-3"
            >
              <span className="bg-ivory-dark relative size-14 shrink-0 overflow-hidden rounded">
                {p.imagePublicId ? (
                  <CloudImage
                    src={p.imagePublicId}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                ) : null}
              </span>
              <span className="flex-1">
                <span className="block font-medium">{p.name}</span>
                <span className="text-ink-muted text-xs">/{p.slug}</span>
              </span>
              <Badge tone={p.status === "PUBLISHED" ? "success" : "neutral"}>
                {p.status}
              </Badge>
            </Link>
          </li>
        ))}
        {items.length === 0 ? (
          <li className="text-ink-muted p-8 text-center">
            No products yet. Create your first draft.
          </li>
        ) : null}
      </ul>
    </>
  );
}

export default function AdminProductsPage() {
  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-wine text-4xl">Products</h1>
        <ButtonLink href="/admin/products/new">New product</ButtonLink>
      </div>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <ProductTable />
      </Suspense>
    </>
  );
}
