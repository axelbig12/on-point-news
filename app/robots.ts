import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/category/", "/article/"],
      disallow: ["/admin", "/admin/", "/login", "/api/"],
    },
    sitemap: [\n      "https://on-point-news-7lei.vercel.app/sitemap.xml",\n      "https://on-point-news-7lei.vercel.app/news-sitemap.xml",\n    ],
    host: "https://on-point-news-7lei.vercel.app",
  };
}
