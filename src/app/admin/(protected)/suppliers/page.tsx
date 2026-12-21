import type { Metadata } from "next";
import { Suspense } from "react";
import { PartyForm } from "@/components/admin/inventory/party-form";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/modules/auth/dal";
import { hasPermission } from "@/modules/auth/permissions";
import { listSuppliers } from "@/modules/inventory/inventory-admin.service";

export const metadata: Metadata = { title: "Suppliers" };

async function List() {
  const user = await requireStaff("inventory.read", "/admin/suppliers");
  const rows = await listSuppliers();
  return (
    <div className="space-y-6">
      {hasPermission(user.permissions, "inventory.write") ? (
        <PartyForm kind="supplier" />
      ) : null}
      <ul className="divide-line border-line bg-surface divide-y rounded-lg border">
        {rows.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-medium">
                {s.name}{" "}
                <span className="text-ink-muted font-mono text-xs">{s.code}</span>
              </p>
              <p className="text-ink-muted text-sm">
                {[s.email, s.phone].filter(Boolean).join(" · ") || "—"} · fresh for{" "}
                {s.stockFreshnessHours}h
              </p>
            </div>
            <Badge tone={s.status === "ACTIVE" ? "success" : "neutral"}>{s.status}</Badge>
          </li>
        ))}
        {rows.length === 0 ? (
          <li className="text-ink-muted p-8 text-center">None yet.</li>
        ) : null}
      </ul>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Suppliers</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List />
      </Suspense>
    </>
  );
}
