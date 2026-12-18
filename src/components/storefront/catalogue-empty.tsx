import { ButtonLink } from "@/components/ui/button";

/** Shown wherever a product grid will appear once the catalogue (Milestone 3) is live. */
export function CatalogueEmpty({ label = "pieces" }: { label?: string }) {
  return (
    <div className="border-line bg-surface rounded-lg border border-dashed px-6 py-16 text-center">
      <p className="font-display text-wine text-3xl">New {label} arriving soon</p>
      <p className="text-ink-muted mx-auto mt-2 max-w-md text-sm">
        We are finishing our first collection. Explore the house in the meantime.
      </p>
      <ButtonLink href="/pages/about" variant="outline" className="mt-6">
        Read our story
      </ButtonLink>
    </div>
  );
}
