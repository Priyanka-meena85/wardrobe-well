import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "My account" };

async function Profile() {
  const user = await requireUser("/account");
  return (
    <div className="border-line bg-surface rounded-lg border p-6">
      <p className="eyebrow">Signed in</p>
      <h1 className="font-display text-wine mt-1 text-4xl">Welcome, {user.name}</h1>
      <p className="text-ink-muted mt-2">{user.email}</p>
      <nav aria-label="Account" className="mt-6 flex flex-wrap gap-6 text-sm">
        <Link href="/account/orders" className="text-wine underline">
          My orders
        </Link>
        <Link href="/account/addresses" className="text-wine underline">
          My addresses
        </Link>
        <Link href="/wishlist" className="text-wine underline">
          Wishlist
        </Link>
      </nav>
      <SignOutButton className="mt-6" />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<Skeleton className="h-48 w-full" />}>
      <Profile />
    </Suspense>
  );
}
