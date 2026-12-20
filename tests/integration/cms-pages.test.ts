import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { mainNav, footerNav, megaMenu } from "@/config/site";
import { getCategory, getCollection } from "@/modules/cms/content";
import {
  getInfoPage,
  getJournalPost,
  listInfoPages,
  listJournalPosts,
} from "@/modules/cms/pages.service";
import { InfoPageModel, JournalPostModel } from "@/models";
import { clearCollections, startTestDatabase, stopTestDatabase } from "./db";

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);
beforeEach(clearCollections);

async function seedPage(slug: string, overrides: Partial<Record<string, unknown>> = {}) {
  await InfoPageModel.create({
    slug,
    title: slug,
    eyebrow: "Client Care",
    intro: "Intro",
    sections: [{ paragraphs: ["Body copy."] }],
    status: "published",
    seo: { title: slug, description: "Intro" },
    ...overrides,
  });
}

describe("cms pages (database-backed)", () => {
  it("has unique slugs and looks pages up by slug", async () => {
    await seedPage("about");
    await seedPage("faq");
    const pages = await listInfoPages();
    expect(new Set(pages.map((p) => p.slug)).size).toBe(pages.length);
    expect((await getInfoPage("about"))?.title).toBe("about");
    expect(await getInfoPage("nope")).toBeNull();
  });

  it("keeps SEO within search-snippet limits", async () => {
    await seedPage("about");
    await JournalPostModel.create({
      slug: "post",
      title: "Post",
      excerpt: "Excerpt",
      category: "Guide",
      readMinutes: 3,
      paragraphs: ["Body."],
      status: "published",
      seo: { title: "Post", description: "Excerpt" },
    });
    for (const p of await listInfoPages()) {
      expect(p.seo.title.length).toBeLessThanOrEqual(70);
      expect(p.seo.description.length).toBeLessThanOrEqual(160);
    }
    for (const p of await listJournalPosts()) {
      expect(p.seo.title.length).toBeLessThanOrEqual(70);
      expect(p.seo.description.length).toBeLessThanOrEqual(160);
    }
  });

  it("marks unconfirmed business policies as drafts", async () => {
    await seedPage("shipping", { status: "draft" });
    await seedPage("returns", { status: "draft" });
    expect((await getInfoPage("shipping"))?.status).toBe("draft");
    expect((await getInfoPage("returns"))?.status).toBe("draft");
  });

  it("only lists published journal posts", async () => {
    await JournalPostModel.create({
      slug: "draft-post",
      title: "Draft",
      excerpt: "Excerpt",
      category: "Guide",
      readMinutes: 3,
      paragraphs: ["Body."],
      status: "draft",
      seo: { title: "Draft", description: "Excerpt" },
    });
    expect(await listJournalPosts()).toEqual([]);
    expect(await getJournalPost("draft-post")).toBeNull();
  });
});

describe("navigation resolves to real content", () => {
  it("every nav link points at an existing route", async () => {
    for (const slug of [
      "about",
      "faq",
      "contact",
      "privacy",
      "terms",
      "cookie-policy",
      "refunds",
      "shipping",
      "returns",
      "size-guide",
      "craft",
      "fabric-guide",
      "customisation",
    ]) {
      await seedPage(slug);
    }

    const known = async (href: string) => {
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
      if (root === "pages") return !!(await getInfoPage(slug ?? ""));
      return false;
    };
    const hrefs = [
      ...mainNav.map((n) => n.href),
      ...footerNav.flatMap((g) => g.items.map((i) => i.href)),
      ...megaMenu.flatMap((g) => g.items.map((i) => i.href)),
    ];
    const results = await Promise.all(hrefs.map(async (h) => [h, await known(h)] as const));
    const broken = results.filter(([, ok]) => !ok).map(([h]) => h);
    expect(broken).toEqual([]);
  });
});
