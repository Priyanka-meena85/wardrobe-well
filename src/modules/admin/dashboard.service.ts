import "server-only";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  InventoryBalanceModel,
  OrderModel,
  RefundModel,
  ReturnRequestModel,
  UserModel,
} from "@/models";

const SOLD = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];
export const LOW_STOCK_AT = 3;

type Total = { _id: null; revenue: number; orders: number; refunded: number };

/** Net revenue (paise) and order count for orders confirmed at or after `since`. */
async function totalsSince(since: Date) {
  const [t] = await OrderModel.aggregate<Total>([
    { $match: { status: { $in: SOLD }, confirmedAt: { $gte: since } } },
    {
      $group: {
        _id: null,
        revenue: { $sum: "$pricing.total" },
        refunded: { $sum: "$amountRefunded" },
        orders: { $sum: 1 },
      },
    },
  ]);
  return { revenue: (t?.revenue ?? 0) - (t?.refunded ?? 0), orders: t?.orders ?? 0 };
}

export async function getDashboard(now = new Date()) {
  await connectToDatabase();
  const day = 86_400_000;
  const since = (n: number) => new Date(now.getTime() - n * day);

  const [
    today,
    week,
    month,
    byStatus,
    toProcess,
    returnsOpen,
    failedRefunds,
    lowStock,
    customers,
    series,
    top,
  ] = await Promise.all([
    totalsSince(since(1)),
    totalsSince(since(7)),
    totalsSince(since(30)),
    OrderModel.aggregate<{ _id: string; n: number }>([
      { $group: { _id: "$status", n: { $sum: 1 } } },
    ]),
    OrderModel.countDocuments({ status: "CONFIRMED" }),
    ReturnRequestModel.countDocuments({ status: { $in: ["REQUESTED", "APPROVED"] } }),
    RefundModel.countDocuments({ status: "FAILED" }),
    InventoryBalanceModel.countDocuments({
      $expr: { $lte: [{ $subtract: ["$onHand", "$reserved"] }, LOW_STOCK_AT] },
    }),
    UserModel.countDocuments({ accountType: "CUSTOMER" }),
    OrderModel.aggregate<{ _id: string; revenue: number; orders: number }>([
      { $match: { status: { $in: SOLD }, confirmedAt: { $gte: since(14) } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$confirmedAt",
              timezone: "Asia/Kolkata",
            },
          },
          revenue: { $sum: { $subtract: ["$pricing.total", "$amountRefunded"] } },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    OrderModel.aggregate<{ _id: string; units: number; revenue: number }>([
      { $match: { status: { $in: SOLD }, confirmedAt: { $gte: since(30) } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.name",
          units: { $sum: "$items.quantity" },
          revenue: { $sum: "$items.net" },
        },
      },
      { $sort: { units: -1, revenue: -1 } },
      { $limit: 5 },
    ]),
  ]);

  return {
    today,
    week,
    month,
    averageOrderValue: month.orders ? Math.round(month.revenue / month.orders) : 0,
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.n])) as Record<
      string,
      number
    >,
    attention: { toProcess, returnsOpen, failedRefunds, lowStock },
    customers,
    series: series.map((s) => ({ date: s._id, revenue: s.revenue, orders: s.orders })),
    topProducts: top.map((t) => ({ name: t._id, units: t.units, revenue: t.revenue })),
  };
}
