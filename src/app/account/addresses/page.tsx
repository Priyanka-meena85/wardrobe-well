import type { Metadata } from "next";
import { Suspense } from "react";
import { AddressBook } from "@/components/orders/address-book";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/modules/auth/dal";
import { listAddresses } from "@/modules/orders/address.service";

export const metadata: Metadata = { title: "My addresses", robots: { index: false } };

async function Book() {
  const user = await requireUser("/account/addresses");
  return <AddressBook initial={await listAddresses(user.id)} />;
}

export default function Page() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">My addresses</h1>
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <Book />
      </Suspense>
    </>
  );
}
