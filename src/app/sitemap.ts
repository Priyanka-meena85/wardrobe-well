import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import { ProductModel } from "@/models";
import { categories, collections, infoPages, journalPosts } from "@/modules/cms/content";

const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const paths = [
    "/",
    "/shop",
    "/journal",
    "/stylist",
    "/try-on",
    ...categories.map((c) => `/category/${c.slug}`),
    ...collections.map((c) => `/collections/${c.slug}`),
    ...infoPages.map((p) => `/pages/${p.slug}`),
    ...journalPosts.map((p) => `/journal/${p.slug}`),
  ].map((path) => ({ url: `${base}${path}` }));

  // Published products only, with their real last-edit date. If the database is unreachable the
  // static pages are still served rather than failing the whole sitemap.
  let products: MetadataRoute.Sitemap = [];
  try {
    await connectToDatabase();
    const rows = await ProductModel.find(
      { status: "PUBLISHED" },
      { slug: 1, updatedAt: 1 },
    )
      .sort({ updatedAt: -1 })
      .limit(5000)
      .lean();
    products = rows.map((p) => ({
      url: `${base}/products/${p.slug}`,
      lastModified: p.updatedAt,
    }));
  } catch (e) {
    console.error("[sitemap] products unavailable", e instanceof Error ? e.message : e);
  }
  return [...paths, ...products];
}
