import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR } from "@/lib/money";
import { getDashboard, LOW_STOCK_AT } from "@/modules/admin/dashboard.service";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Dashboard" };

function Card({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="border-line bg-surface rounded-lg border p-5">
      <p className="text-ink-muted text-sm">{label}</p>
      <p className="font-display text-wine mt-1 text-3xl">{value}</p>
      {hint ? <p className="text-ink-muted mt-1 text-xs">{hint}</p> : null}
    </div>
  );
}

function Attention({ href, n, label }: { href: string; n: number; label: string }) {
  return (
    <Link
      href={href}
      className={`flex items-center justify-between rounded-lg border p-4 text-sm transition-colors ${
        n > 0
          ? "border-warning/40 bg-warning/5 hover:bg-warning/10"
          : "border-line bg-surface"
      }`}
    >
      <span>{label}</span>
      <strong className="text-lg">{n}</strong>
    </Link>
  );
}

async function Overview() {
  const user = await requireStaff("admin.access", "/admin/dashboard");
  const can = (p: string) =>
    user.permissions.includes("*") || user.permissions.includes(p);
  const showSales = can("orders.read");
  const d = showSales ? await getDashboard() : null;
  const max = d ? Math.max(1, ...d.series.map((s) => s.revenue)) : 1;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-wine text-4xl">Welcome back, {user.name}</h1>
        <p className="text-ink-muted mt-1">
          Revenue is net of refunds. Prices include GST.
        </p>
      </div>
      {d ? (
        <>
          <section
            aria-label="Sales"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <Card
              label="Last 24 hours"
              value={formatINR(d.today.revenue)}
              hint={`${d.today.orders} order(s)`}
            />
            <Card
              label="Last 7 days"
              value={formatINR(d.week.revenue)}
              hint={`${d.week.orders} order(s)`}
            />
            <Card
              label="Last 30 days"
              value={formatINR(d.month.revenue)}
              hint={`${d.month.orders} order(s)`}
            />
            <Card
              label="Average order (30 days)"
              value={formatINR(d.averageOrderValue)}
              hint={`${d.customers} customer(s) in total`}
            />
          </section>

          <section aria-labelledby="needs">
            <h2 id="needs" className="font-heading mb-3 text-xl">
              Needs attention
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Attention
                href="/admin/orders?status=CONFIRMED"
                n={d.attention.toProcess}
                label="Orders to process"
              />
              <Attention
                href="/admin/orders"
                n={d.attention.returnsOpen}
                label="Returns in progress"
              />
              <Attention
                href="/admin/orders"
                n={d.attention.failedRefunds}
                label="Failed refunds"
              />
              <Attention
                href="/admin/inventory"
                n={d.attention.lowStock}
                label={`Low stock (≤ ${LOW_STOCK_AT})`}
              />
            </div>
          </section>

          <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
            <section
              aria-labelledby="trend"
              className="border-line bg-surface rounded-lg border p-5"
            >
              <h2 id="trend" className="font-heading mb-4 text-xl">
                Revenue, last 14 days
              </h2>
              {d.series.length === 0 ? (
                <p className="text-ink-muted text-sm">No sales yet.</p>
              ) : (
                <ul className="flex h-40 items-end gap-2" aria-label="Daily revenue">
                  {d.series.map((s) => (
                    <li
                      key={s.date}
                      className="flex flex-1 flex-col items-center justify-end gap-1"
                    >
                      <div
                        className="bg-wine w-full rounded-t"
                        style={{
                          height: `${Math.max(4, Math.round((s.revenue / max) * 100))}%`,
                        }}
                        title={`${s.date}: ${formatINR(s.revenue)} from ${s.orders} order(s)`}
                      />
                      <span className="text-ink-muted text-[10px]">
                        {s.date.slice(8)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section
              aria-labelledby="top"
              className="border-line bg-surface rounded-lg border p-5"
            >
              <h2 id="top" className="font-heading mb-4 text-xl">
                Best sellers (30 days)
              </h2>
              {d.topProducts.length === 0 ? (
                <p className="text-ink-muted text-sm">Nothing sold yet.</p>
              ) : (
                <ol className="space-y-3 text-sm">
                  {d.topProducts.map((t) => (
                    <li key={t.name} className="flex justify-between gap-3">
                      <span>{t.name}</span>
                      <span className="text-ink-muted">{t.units} sold</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </>
      ) : (
        <p className="text-ink-muted max-w-xl">
          Use the menu to open the areas you have access to.
        </p>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Overview />
    </Suspense>
  );
}
