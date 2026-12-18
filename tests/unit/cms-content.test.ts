import { describe, expect, it } from "vitest";
import { mainNav, footerNav, megaMenu } from "@/config/site";
import {
  categories,
  collections,
  getCategory,
  getCollection,
  getInfoPage,
  getJournalPost,
  infoPages,
  journalPosts,
} from "@/modules/cms/content";

const unique = (xs: string[]) => new Set(xs).size === xs.length;

describe("cms content", () => {
  it("has unique slugs in every content type", () => {
    for (const list of [categories, collections, infoPages, journalPosts]) {
      expect(unique(list.map((x) => x.slug))).toBe(true);
    }
  });
  it("looks content up by slug and returns undefined for unknown slugs", () => {
    expect(getCategory("sarees")?.name).toBe("Sarees");
    expect(getCollection("festive")).toBeDefined();
    expect(getInfoPage("about")).toBeDefined();
    expect(getJournalPost("nope")).toBeUndefined();
    expect(getCategory("../etc/passwd")).toBeUndefined();
  });
  it("keeps SEO within search-snippet limits", () => {
    for (const x of [...categories, ...collections, ...infoPages, ...journalPosts]) {
      expect(x.seo.title.length).toBeLessThanOrEqual(70);
      expect(x.seo.description.length).toBeLessThanOrEqual(160);
    }
  });
  it("marks unconfirmed business policies as drafts", () => {
    expect(getInfoPage("shipping")?.status).toBe("draft");
    expect(getInfoPage("returns")?.status).toBe("draft");
  });
});

describe("navigation resolves to real content", () => {
  const known = (href: string) => {
    const path = href.split("?")[0] ?? "";
    const [, root, slug] = path.split("/");
    if (
      path === "/" ||
      ["shop", "journal", "account", "cart", "wishlist", "stylist", "try-on"].includes(
        root ?? "",
      )
    )
      return true;
    if (root === "category") return !!getCategory(slug ?? "");
    if (root === "collections") return !!getCollection(slug ?? "");
    if (root === "pages") return !!getInfoPage(slug ?? "");
    return false;
  };
  it("every nav link points at an existing route", () => {
    const hrefs = [
      ...mainNav.map((n) => n.href),
      ...footerNav.flatMap((g) => g.items.map((i) => i.href)),
      ...megaMenu.flatMap((g) => g.items.map((i) => i.href)),
    ];
    const broken = hrefs.filter((h) => !known(h));
    expect(broken).toEqual([]);
  });
});
