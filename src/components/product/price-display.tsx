import { discountPercent, formatINR, type Paise } from "@/lib/money";
import { cn } from "@/lib/utils";

export function PriceDisplay({
  mrp,
  selling,
  className,
}: {
  mrp: Paise;
  selling: Paise;
  className?: string;
}) {
  const off = discountPercent(mrp, selling);
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className="text-ink font-medium">{formatINR(selling)}</span>
      {off > 0 ? (
        <>
          <s className="text-ink-muted text-sm">
            <span className="sr-only">Original price </span>
            {formatINR(mrp)}
          </s>
          <span className="text-success text-sm">{off}% off</span>
        </>
      ) : null}
    </p>
  );
}
