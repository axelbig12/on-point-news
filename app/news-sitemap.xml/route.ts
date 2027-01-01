import { publicDb } from "@/lib/supabase/public";

const siteUrl = "https://on-point-news-7lei.vercel.app";
// The News sitemap has a strict 48-hour freshness window. Keep ISR and CDN
// caching short so expired stories do not linger in the sitemap after cutoff.
export const revalidate = 60;

function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\\\"/g, "&quot;").replace(/'/g, "&apos;");
}

export async function GET() {
  const now = new Date();
  const cutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString();
  const db = publicDb();
  const { data: stories, error } = await db
    .from("articles")
    .select("headline,slug,publish_at")
    .eq("status", "published")
    .gte("publish_at", cutoff)
    .lte("publish_at", now.toISOString())
    .order("publish_at", { ascending: false })
    .limit(1000);

  if (error) {
    console.error("Google News sitemap query failed:", error.message);
    return new Response("Unable to generate news sitemap", { status: 500 });
  }

  const entries = (stories ?? []).map((story) => `  <url>\\n    <loc>${siteUrl}/article/${xmlEscape(story.slug)}</loc>\\n    <news:news>\\n      <news:publication>\\n        <news:name>On Point News</news:name>\\n        <news:language>en</news:language>\\n      </news:publication>\\n      <news:publication_date>${new Date(story.publish_at).toISOString()}</news:publication_date>\\n      <news:title>${xmlEscape(story.headline)}</news:title>\\n    </news:news>\\n  </url>`).join("\\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\\n${entries}\\n</urlset>`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=60",
    },
  });
}
