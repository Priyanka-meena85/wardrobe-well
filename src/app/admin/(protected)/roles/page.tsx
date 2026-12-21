import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleManager } from "@/components/admin/team-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { listRoles } from "@/modules/admin/access.service";
import { requireStaff } from "@/modules/auth/dal";
import { PERMISSIONS } from "@/modules/auth/permissions";

export const metadata: Metadata = { title: "Roles" };

async function Roles() {
  const me = await requireStaff("roles.manage", "/admin/roles");
  const roles = await listRoles();
  const canGrant = me.permissions.includes("*")
    ? [...PERMISSIONS]
    : PERMISSIONS.filter((p) => me.permissions.includes(p));
  return (
    <RoleManager roles={roles} allPermissions={[...PERMISSIONS]} canGrant={canGrant} />
  );
}

export default function Page() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Roles</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Roles />
      </Suspense>
    </>
  );
}
