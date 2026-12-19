import { Suspense } from "react";
import { AccountNav } from "@/components/account/account-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/modules/auth/dal";

/** Session is read at request time, so it streams in behind Suspense (Cache Components). */
async function AccountGate({ children }: { children: React.ReactNode }) {
  await requireUser("/account");
  return (
    <>
      <AccountNav />
      {children}
    </>
  );
}

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <>
      <SiteHeader />
      <main className="container-page flex-1 py-12">
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>
          <AccountGate>{children}</AccountGate>
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
