import { Stagger, StaggerItem } from "@/components/animations/reveal";
import { ProductCard, type ProductCardData } from "./product-card";
import { Skeleton } from "@/components/ui/skeleton";

export function ProductGrid({ products }: { products: ProductCardData[] }) {
  if (products.length === 0) {
    return <p className="text-ink-muted py-12 text-center">No products to show yet.</p>;
  }
  return (
    <Stagger className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <StaggerItem key={p.slug}>
          <ProductCard product={p} />
        </StaggerItem>
      ))}
    </Stagger>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="aspect-[3/4] w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}
