import { connection } from "next/server";
import { siteConfig } from "@/config/site";
import { categories, collections } from "@/modules/cms/content";
import { listInfoPages } from "@/modules/cms/pages.service";

const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3470";

/**
 * /llms.txt: a proposed, unofficial plain-text guide for AI tools (llmstxt.org). It is a courtesy
 * map of the site, not a ranking signal, and no search engine promises to read it.
 */
export async function GET() {
  await connection();
  let infoPages: Awaited<ReturnType<typeof listInfoPages>> = [];
  try {
    infoPages = await listInfoPages();
  } catch (e) {
    console.error("[llms.txt] info pages unavailable", e instanceof Error ? e.message : e);
  }
  const lines = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.description}`,
    "",
    "Indian women's ethnic wear sold directly by the brand (not a marketplace). Prices are in INR and include GST. Orders ship across India.",
    "",
    "## Shop",
    `- [All products](${base}/shop)`,
    ...categories.map((c) => `- [${c.name}](${base}/category/${c.slug}): ${c.intro}`),
    "",
    "## Collections",
    ...collections.map((c) => `- [${c.name}](${base}/collections/${c.slug})`),
    "",
    "## Policies and help",
    ...infoPages.map((p) => `- [${p.title}](${base}/pages/${p.slug})`),
    "",
    "## Not for indexing",
    "Account, bag, checkout and admin areas are private.",
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
