import type { Metadata } from "next";
import { Suspense } from "react";
import { NewProductForm } from "@/components/admin/product/new-product-form";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "New product" };

async function Gate() {
  await requireStaff("catalogue.write", "/admin/products/new");
  return <NewProductForm />;
}

export default function NewProductPage() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">New product</h1>
      <Suspense fallback={null}>
        <Gate />
      </Suspense>
    </>
  );
}
