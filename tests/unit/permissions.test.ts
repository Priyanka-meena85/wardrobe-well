import { describe, expect, it } from "vitest";
import { SYSTEM_ROLES, hasPermission } from "@/modules/auth/permissions";

describe("hasPermission", () => {
  it("wildcard grants everything", () => {
    expect(hasPermission(["*"], ["staff.manage", "audit.read"])).toBe(true);
  });
  it("requires every listed permission", () => {
    expect(
      hasPermission(["admin.access", "orders.read"], ["admin.access", "orders.read"]),
    ).toBe(true);
    expect(hasPermission(["admin.access"], ["admin.access", "orders.write"])).toBe(false);
  });
  it("denies with no grants", () => {
    expect(hasPermission([], "admin.access")).toBe(false);
  });
  it("no non-super-admin system role can manage staff or roles", () => {
    for (const role of SYSTEM_ROLES.filter((r) => r.key !== "super_admin")) {
      expect(role.permissions).not.toContain("staff.manage");
      expect(role.permissions).not.toContain("roles.manage");
      expect(role.permissions).not.toContain("*");
    }
  });
});
