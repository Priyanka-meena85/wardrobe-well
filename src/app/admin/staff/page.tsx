import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffManager } from "@/components/admin/team-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { listRoles, listStaff } from "@/modules/admin/access.service";
import { requireStaff } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Team" };

async function Team() {
  const me = await requireStaff("staff.manage", "/admin/staff");
  const [staff, roles] = await Promise.all([listStaff(), listRoles()]);
  // Only offer roles this person is allowed to hand out.
  const grantable = roles.filter(
    (r) =>
      me.permissions.includes("*") ||
      r.permissions.every((p) => p !== "*" && me.permissions.includes(p)),
  );
  return <StaffManager staff={staff} roles={grantable} meId={me.id} />;
}

export default function Page() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Team</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Team />
      </Suspense>
    </>
  );
}
