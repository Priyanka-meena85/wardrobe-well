import type { Metadata } from "next";
import { Suspense } from "react";
import { CouponForm } from "@/components/admin/coupon-form";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR } from "@/lib/money";
import { requireStaff } from "@/modules/auth/dal";
import { listCoupons } from "@/modules/pricing/coupons.service";

export const metadata: Metadata = { title: "Coupons" };

async function List() {
  await requireStaff("marketing.write", "/admin/coupons");
  const rows = await listCoupons();
  return (
    <div className="space-y-6">
      <CouponForm />
      <ul className="divide-line border-line bg-surface divide-y rounded-lg border">
        {rows.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-mono font-medium">{c.code}</p>
              <p className="text-ink-muted text-sm">
                {c.type === "PERCENT"
                  ? `${c.value / 100}% off`
                  : `${formatINR(c.value)} off`}
                {c.minSubtotal ? ` · min ${formatINR(c.minSubtotal)}` : ""} · used{" "}
                {c.usedCount}
                {c.usageLimit ? ` of ${c.usageLimit}` : ""}
              </p>
            </div>
            <Badge tone={c.status === "ACTIVE" ? "success" : "neutral"}>{c.status}</Badge>
          </li>
        ))}
        {rows.length === 0 ? (
          <li className="text-ink-muted p-8 text-center">No coupons yet.</li>
        ) : null}
      </ul>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Coupons</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List />
      </Suspense>
    </>
  );
}
