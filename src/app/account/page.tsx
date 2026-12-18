import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProfileForm } from "@/components/account/profile-form";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Skeleton } from "@/components/ui/skeleton";
import { connectToDatabase } from "@/lib/db/mongoose";
import { UserModel } from "@/models";
import { requireUser } from "@/modules/auth/dal";
import { toObjectId } from "@/modules/catalogue/catalogue.service";

export const metadata: Metadata = { title: "My account" };

async function Profile() {
  const user = await requireUser("/account");
  await connectToDatabase();
  const doc = await UserModel.findById(toObjectId(user.id), {
    name: 1,
    phone: 1,
    measurements: 1,
    deletionRequestedAt: 1,
  }).lean();

  return (
    <div className="space-y-8">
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
          <Link href="/account/security" className="text-wine underline">
            Sign-in security
          </Link>
          <Link href="/account/support" className="text-wine underline">
            Support tickets
          </Link>
          <Link href="/wishlist" className="text-wine underline">
            Wishlist
          </Link>
        </nav>
        <SignOutButton className="mt-6" />
      </div>

      <ProfileForm
        initial={{
          name: doc?.name ?? user.name,
          phone: doc?.phone ?? "",
          measurements: Object.fromEntries(
            Object.entries(doc?.measurements ?? {}).filter(
              ([, v]) => typeof v === "string",
            ),
          ),
          deletionRequestedAt: doc?.deletionRequestedAt
            ? doc.deletionRequestedAt.toISOString()
            : null,
        }}
      />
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
