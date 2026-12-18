/**
 * Permission catalogue for staff RBAC.
 * Customers and suppliers are separate account types and never receive staff
 * permissions; supplier scoping is enforced by ownership checks (Milestone 7).
 */
export const PERMISSIONS = [
  "admin.access",
  "catalogue.read",
  "catalogue.write",
  "catalogue.publish",
  "inventory.read",
  "inventory.write",
  "orders.read",
  "orders.write",
  "customers.read",
  "customers.write",
  "marketing.write",
  "content.write",
  "analytics.read",
  "staff.manage",
  "roles.manage",
  "settings.manage",
  "audit.read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Granted only to the super-admin role: implies every permission. */
export const WILDCARD_PERMISSION = "*" as const;
export type PermissionGrant = Permission | typeof WILDCARD_PERMISSION;

export const ACCOUNT_TYPES = ["CUSTOMER", "STAFF", "SUPPLIER"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const USER_STATUSES = ["ACTIVE", "BLOCKED", "INVITED"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}

export function hasPermission(
  granted: readonly string[],
  required: Permission | readonly Permission[],
): boolean {
  if (granted.includes(WILDCARD_PERMISSION)) return true;
  const needed = Array.isArray(required) ? required : [required as Permission];
  return needed.every((p) => granted.includes(p));
}

/** System roles created by `npm run db:setup`. Custom roles can be added later in /admin/roles. */
export const SYSTEM_ROLES: {
  key: string;
  label: string;
  permissions: PermissionGrant[];
}[] = [
  { key: "super_admin", label: "Super Admin", permissions: [WILDCARD_PERMISSION] },
  {
    key: "catalogue_manager",
    label: "Catalogue Manager",
    permissions: [
      "admin.access",
      "catalogue.read",
      "catalogue.write",
      "catalogue.publish",
      "inventory.read",
      "content.write",
    ],
  },
  {
    key: "operations",
    label: "Operations",
    permissions: [
      "admin.access",
      "catalogue.read",
      "inventory.read",
      "inventory.write",
      "orders.read",
      "orders.write",
      "customers.read",
    ],
  },
  {
    key: "support",
    label: "Customer Support",
    permissions: ["admin.access", "orders.read", "customers.read", "catalogue.read"],
  },
];
