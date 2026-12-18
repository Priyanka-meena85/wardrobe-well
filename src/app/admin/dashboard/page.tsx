import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Dashboard" };

async function Overview() {
  const user = await requireStaff("admin.access", "/admin/dashboard");
  return (
    <>
      <h1 className="font-display text-wine text-4xl">Welcome back, {user.name}</h1>
      <p className="text-ink-muted mt-2 max-w-xl">
        Admin foundation is in place and protected. Sales, inventory and order widgets
        arrive with their modules.
      </p>
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-24 w-full max-w-xl" />}>
      <Overview />
    </Suspense>
  );
}
