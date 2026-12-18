import { describe, expect, it } from "vitest";
import { cloudinaryUrl, PUBLIC_ID_PATTERN } from "@/lib/media/cloudinary-url";
import { slugify } from "@/modules/catalogue/slug";
import {
  listQuerySchema,
  reviewInputSchema,
  variantInputSchema,
} from "@/modules/catalogue/schemas";

describe("slugify", () => {
  it("makes URL-safe slugs", () => {
    expect(slugify("Royal Zari Anarkali!")).toBe("royal-zari-anarkali");
    expect(slugify("  Café – Saree  ")).toBe("cafe-saree");
    expect(slugify("../../etc")).toBe("etc");
  });
});

describe("listQuerySchema", () => {
  it("converts rupee prices to integer paise and splits CSV filters", () => {
    const q = listQuerySchema.parse({
      minPrice: "999",
      maxPrice: "5000.50",
      size: "S, M ,L",
      color: "Wine",
    });
    expect(q.minPrice).toBe(99900);
    expect(q.maxPrice).toBe(500050);
    expect(q.size).toEqual(["S", "M", "L"]);
    expect(q.page).toBe(1);
    expect(q.limit).toBe(20);
  });
  it("caps page size and rejects bad values", () => {
    expect(listQuerySchema.safeParse({ limit: "500" }).success).toBe(false);
    expect(listQuerySchema.safeParse({ sort: "random" }).success).toBe(false);
    expect(listQuerySchema.safeParse({ category: "Bad Slug!" }).success).toBe(false);
    expect(listQuerySchema.safeParse({ minPrice: "-5" }).success).toBe(false);
  });
});

describe("variantInputSchema", () => {
  const ok = {
    sku: "aav-001-wm",
    size: "M",
    color: "Wine",
    mrp: 399900,
    selling: 399900,
  };
  it("normalises SKU and rejects selling above MRP", () => {
    expect(variantInputSchema.parse(ok).sku).toBe("AAV-001-WM");
    expect(variantInputSchema.safeParse({ ...ok, selling: 500000 }).success).toBe(false);
  });
  it("rejects fractional paise", () => {
    expect(
      variantInputSchema.safeParse({ ...ok, mrp: 100.5, selling: 100 }).success,
    ).toBe(false);
  });
});

describe("reviewInputSchema", () => {
  it("requires 1-5 integer rating and a real body", () => {
    expect(
      reviewInputSchema.safeParse({ rating: 5, body: "Lovely fabric and fit." }).success,
    ).toBe(true);
    expect(
      reviewInputSchema.safeParse({ rating: 6, body: "Lovely fabric and fit." }).success,
    ).toBe(false);
    expect(
      reviewInputSchema.safeParse({ rating: 4.5, body: "Lovely fabric and fit." })
        .success,
    ).toBe(false);
    expect(reviewInputSchema.safeParse({ rating: 5, body: "short" }).success).toBe(false);
  });
});

describe("cloudinary public ids", () => {
  it("accepts folder-style ids and rejects URL tricks", () => {
    expect(PUBLIC_ID_PATTERN.test("wardrobewell/products/abc123")).toBe(true);
    for (const bad of ["../x", "a b", "http://evil.com/x", "a?b=1", "a#b", "/abs"]) {
      expect(PUBLIC_ID_PATTERN.test(bad)).toBe(false);
    }
  });
  it("returns undefined for invalid ids", () => {
    expect(cloudinaryUrl("../etc/passwd")).toBeUndefined();
  });
});
