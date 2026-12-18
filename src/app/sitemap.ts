import type { MetadataRoute } from "next";
import { categories, collections, infoPages, journalPosts } from "@/modules/cms/content";

const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/shop",
    "/journal",
    ...categories.map((c) => `/category/${c.slug}`),
    ...collections.map((c) => `/collections/${c.slug}`),
    ...infoPages.map((p) => `/pages/${p.slug}`),
    ...journalPosts.map((p) => `/journal/${p.slug}`),
  ];
  return paths.map((path) => ({ url: `${base}${path}` }));
}
