import { siteConfig } from "@/config/site";
import { categories, collections } from "@/modules/cms/content";
import { listInfoPages } from "@/modules/cms/pages.service";

const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

/**
 * /llms.txt: a proposed, unofficial plain-text guide for AI tools (llmstxt.org). It is a courtesy
 * map of the site, not a ranking signal, and no search engine promises to read it.
 */
export async function GET() {
  const infoPages = await listInfoPages();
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
