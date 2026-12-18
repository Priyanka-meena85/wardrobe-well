import { Stagger, StaggerItem } from "@/components/animations/reveal";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProductListItem } from "@/modules/catalogue/types";
import { ProductCard } from "./product-card";

export function ProductGrid({ products }: { products: ProductListItem[] }) {
  return (
    <Stagger className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4">
      {products.map((p) => (
        <StaggerItem key={p.id}>
          <ProductCard
            product={{
              ...p,
              badge:
                p.badge ??
                (p.isNew ? "New" : p.madeToOrder ? "Made to order" : undefined),
            }}
          />
        </StaggerItem>
      ))}
    </Stagger>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="aspect-[4/5] w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}
