import Link from "next/link";
import { TiltCard } from "@/components/animations/tilt-card";
import { WishlistButton } from "@/components/shop/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { CloudImage } from "@/components/ui/cloud-image";
import { QuickView } from "./quick-view";
import { PriceDisplay } from "./price-display";

export type ProductCardData = {
  id?: string;
  slug: string;
  name: string;
  categoryLabel?: string;
  imagePublicId?: string;
  mrp: number;
  selling: number;
  badge?: string;
  ratingAverage?: number;
  ratingCount?: number;
};

export function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <TiltCard className="group relative">
      <article>
        <Link href={`/products/${product.slug}`} className="block">
          <div className="bg-ivory-dark relative aspect-[3/4] overflow-hidden rounded-lg">
            {product.imagePublicId ? (
              <CloudImage
                src={product.imagePublicId}
                alt={product.name}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                className="ease-brand object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div
                aria-hidden
                className="from-wine-100 to-ivory-dark font-display text-wine/40 flex size-full items-center justify-center bg-gradient-to-br text-5xl"
              >
                ww
              </div>
            )}
            {product.badge ? (
              <Badge tone="gold" className="absolute top-3 left-3">
                {product.badge}
              </Badge>
            ) : null}
          </div>
          <div className="mt-3 space-y-1">
            {product.categoryLabel ? (
              <p className="eyebrow">{product.categoryLabel}</p>
            ) : null}
            <h3 className="font-heading text-ink group-hover:text-wine text-base">
              {product.name}
            </h3>
            <PriceDisplay mrp={product.mrp} selling={product.selling} />
            {product.ratingCount ? (
              <p className="text-ink-muted text-xs">
                <span aria-hidden>★</span> {product.ratingAverage?.toFixed(1)} (
                {product.ratingCount})
              </p>
            ) : null}
          </div>
        </Link>
      </article>
      <WishlistButton
        productId={product.id}
        label={product.name}
        className="absolute top-3 right-3"
      />
      <QuickView slug={product.slug} name={product.name} />
    </TiltCard>
  );
}
