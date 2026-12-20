import { describe, expect, it } from "vitest";
import { categories, collections, getCategory, getCollection } from "@/modules/cms/content";

const unique = (xs: string[]) => new Set(xs).size === xs.length;

describe("cms content", () => {
  it("has unique slugs in every content type", () => {
    for (const list of [categories, collections]) {
      expect(unique(list.map((x) => x.slug))).toBe(true);
    }
  });
  it("looks content up by slug and returns undefined for unknown slugs", () => {
    expect(getCategory("3-piece-suit-sets")?.name).toBe("3-Piece Suit Sets");
    expect(getCollection("festive")).toBeDefined();
    expect(getCategory("../etc/passwd")).toBeUndefined();
  });
  it("keeps SEO within search-snippet limits", () => {
    for (const x of [...categories, ...collections]) {
      expect(x.seo.title.length).toBeLessThanOrEqual(70);
      expect(x.seo.description.length).toBeLessThanOrEqual(160);
    }
  });
});
