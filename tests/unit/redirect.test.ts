import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/utils";

describe("safeRedirectPath (open-redirect guard)", () => {
  it("allows same-site relative paths", () => {
    expect(safeRedirectPath("/admin/dashboard")).toBe("/admin/dashboard");
    expect(safeRedirectPath("/shop?sort=newest")).toBe("/shop?sort=newest");
  });
  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "evil.example",
    "",
  ])("rejects %j", (value) => {
    expect(safeRedirectPath(value, "/safe")).toBe("/safe");
  });
  it("rejects non-strings", () => {
    expect(safeRedirectPath(undefined, "/safe")).toBe("/safe");
    expect(safeRedirectPath(["/a"], "/safe")).toBe("/safe");
  });
});
