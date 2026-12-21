import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductEditor } from "@/components/admin/product/product-editor";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/modules/auth/dal";
import { hasPermission } from "@/modules/auth/permissions";
import {
  getProductForAdmin,
  listActiveCategories,
} from "@/modules/catalogue/catalogue.service";

export const metadata: Metadata = { title: "Edit product" };

async function Editor({
  params,
}: {
  params: PageProps<"/admin/products/[id]">["params"];
}) {
  const { id } = await params;
  const user = await requireStaff("catalogue.read", `/admin/products/${id}`);
  const [product, categories] = await Promise.all([
    getProductForAdmin(id).catch(() => null),
    listActiveCategories(),
  ]);
  if (!product) notFound();
  return (
    <ProductEditor
      initial={product}
      categories={categories}
      canPublish={hasPermission(user.permissions, "catalogue.publish")}
    />
  );
}

export default function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Editor params={props.params} />
    </Suspense>
  );
}
