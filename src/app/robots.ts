import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3470";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private, transactional and duplicate-content pages stay out of search results.
        disallow: [
          "/admin",
          "/supplier",
          "/account",
          "/api/",
          "/styleguide",
          "/checkout",
          "/cart",
          "/wishlist",
          "/unsubscribe",
          "/login",
          "/register",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
