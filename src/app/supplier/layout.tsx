import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSupplier } from "@/modules/auth/dal";

export const metadata = {
  title: "Supplier portal",
  robots: { index: false, follow: false },
};

async function SupplierGate({ children }: { children: React.ReactNode }) {
  await requireSupplier("/supplier/dashboard");
  return <>{children}</>;
}

export default function SupplierLayout({ children }: LayoutProps<"/supplier">) {
  return (
    <main className="container-page flex-1 py-12">
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <SupplierGate>{children}</SupplierGate>
      </Suspense>
    </main>
  );
}
