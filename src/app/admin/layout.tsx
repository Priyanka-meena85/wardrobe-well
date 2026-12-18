import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | HOUSE OF D'SEEHRA Admin" },
  robots: { index: false, follow: false },
};

/**
 * Layout-level gate. Pages ALSO call requireStaff with their own permission,
 * because layouts do not re-run on every client navigation.
 */
async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireStaff("admin.access", "/admin/dashboard");
  return <>{children}</>;
}

async function UserMenu() {
  const user = await requireStaff("admin.access", "/admin/dashboard");
  return (
    <div className="flex items-center gap-3">
      <span className="text-ink-muted hidden text-sm sm:inline">{user.name}</span>
      <SignOutButton />
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="bg-ivory flex min-h-screen flex-col md:flex-row">
      <aside className="border-line bg-surface border-b md:w-60 md:border-r md:border-b-0">
        <div className="flex h-16 items-center px-5">
          <Link
            href="/admin/dashboard"
            className="font-display text-wine text-xl font-semibold tracking-wide"
          >
            HOUSE OF D&apos;SEEHRA
          </Link>
        </div>
        <AdminSidebar />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-line bg-surface flex h-16 items-center justify-between border-b px-5">
          <p className="eyebrow">Admin</p>
          <Suspense fallback={<Skeleton className="h-9 w-32" />}>
            <UserMenu />
          </Suspense>
        </header>
        <main className="flex-1 p-5 md:p-8">
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <AdminGate>{children}</AdminGate>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
