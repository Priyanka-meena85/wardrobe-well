import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { formatINR } from "@/lib/money";
import {
  CampaignModel,
  CartModel,
  CouponRedemptionModel,
  NewsletterSubscriberModel,
  OrderModel,
  ProductModel,
  UserModel,
} from "@/models";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Analytics" };

const SOLD = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="border-line bg-surface rounded-lg border p-5">
      <p className="text-ink-muted text-sm">{label}</p>
      <p className="font-display text-wine mt-1 text-3xl">{value}</p>
      {hint ? <p className="text-ink-muted mt-1 text-xs">{hint}</p> : null}
    </div>
  );
}

async function AnalyticsView() {
  await requireStaff("analytics.read", "/admin/analytics");
  await connectToDatabase();

  const [
    salesAgg,
    cancelledCount,
    totalOrders,
    customersTotal,
    repeatAgg,
    activeProducts,
    topProducts,
    couponRedemptions,
    subscribers,
    campaignsSent,
    abandonedCarts,
  ] = await Promise.all([
    OrderModel.aggregate<{
      _id: null;
      gross: number;
      refunded: number;
      orders: number;
    }>([
      { $match: { status: { $in: SOLD } } },
      {
        $group: {
          _id: null,
          gross: { $sum: "$pricing.total" },
          refunded: { $sum: "$amountRefunded" },
          orders: { $sum: 1 },
        },
      },
    ]),
    OrderModel.countDocuments({ status: "CANCELLED" }),
    OrderModel.countDocuments(),
    UserModel.countDocuments({ accountType: "CUSTOMER" }),
    OrderModel.aggregate<{ _id: null; repeatCustomers: number }>([
      { $match: { status: { $in: SOLD } } },
      { $group: { _id: "$userId", n: { $sum: 1 } } },
      { $match: { n: { $gte: 2 } } },
      { $count: "repeatCustomers" },
    ]),
    ProductModel.countDocuments({ status: "PUBLISHED" }),
    OrderModel.aggregate<{ _id: string; units: number; revenue: number }>([
      { $match: { status: { $in: SOLD } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.name",
          units: { $sum: "$items.quantity" },
          revenue: { $sum: "$items.net" },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 8 },
    ]),
    CouponRedemptionModel.countDocuments(),
    NewsletterSubscriberModel.countDocuments({ status: "SUBSCRIBED" }),
    CampaignModel.countDocuments({ status: "SENT" }),
    CartModel.countDocuments({ "lines.0": { $exists: true } }),
  ]);

  const s = salesAgg[0] ?? { gross: 0, refunded: 0, orders: 0 };
  const net = s.gross - s.refunded;
  const aov = s.orders > 0 ? Math.round(net / s.orders) : 0;
  const cancelRate =
    totalOrders > 0 ? ((cancelledCount / totalOrders) * 100).toFixed(1) : "0.0";
  const repeatCustomers = repeatAgg[0]?.repeatCustomers ?? 0;

  return (
    <div className="space-y-10">
      <section aria-labelledby="sales-bi" className="space-y-4">
        <h2 id="sales-bi" className="font-heading text-wine text-2xl">
          Sales &amp; Revenue Analytics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            label="Gross revenue"
            value={formatINR(s.gross)}
            hint={`${s.orders} paid orders`}
          />
          <Metric
            label="Net revenue"
            value={formatINR(net)}
            hint={`Refunded ${formatINR(s.refunded)}`}
          />
          <Metric label="Average order value" value={formatINR(aov)} />
          <Metric
            label="Cancellation rate"
            value={`${cancelRate}%`}
            hint={`${cancelledCount} cancelled`}
          />
        </div>
      </section>

      <section aria-labelledby="cust-mkt-bi" className="space-y-4">
        <h2 id="cust-mkt-bi" className="font-heading text-wine text-2xl">
          Customer &amp; Marketing Analytics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            label="Total customers"
            value={String(customersTotal)}
            hint={`${repeatCustomers} repeat buyer(s)`}
          />
          <Metric label="Published products" value={String(activeProducts)} />
          <Metric label="Coupon redemptions" value={String(couponRedemptions)} />
          <Metric
            label="Active subscribers"
            value={String(subscribers)}
            hint={`${campaignsSent} campaigns · ${abandonedCarts} active bags`}
          />
        </div>
      </section>

      <section aria-labelledby="prod-bi" className="space-y-4">
        <h2 id="prod-bi" className="font-heading text-wine text-2xl">
          Top Performing Products
        </h2>
        <div className="border-line bg-surface overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="border-line text-ink-muted border-b">
              <tr>
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5 text-right">Units sold</th>
                <th className="px-4 py-2.5 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((p) => (
                <tr key={p._id} className="border-line border-b last:border-0">
                  <td className="px-4 py-2.5 font-medium">{p._id}</td>
                  <td className="px-4 py-2.5 text-right">{p.units}</td>
                  <td className="px-4 py-2.5 text-right">{formatINR(p.revenue)}</td>
                </tr>
              ))}
              {topProducts.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-ink-muted px-4 py-8 text-center">
                    No completed orders yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">
        Analytics &amp; Business Intelligence
      </h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <AnalyticsView />
      </Suspense>
    </>
  );
}
