import type { MetadataRoute } from "next";
import { serverDb } from "@/lib/supabase/server";

const siteUrl = "https://on-point-news-7lei.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date().toISOString();
  const db = await serverDb();
  const [{ data: categories }, { data: stories }] = await Promise.all([
    db.from("categories").select("slug"),
    db.from("articles")
      .select("slug,publish_at,updated_at")
      .eq("status", "published")
      .lte("publish_at", now)
      .order("publish_at", { ascending: false })
      .limit(5000),
  ]);

  return [
    { url: siteUrl, lastModified: new Date(), changeFrequency: "hourly", priority: 1 },
    ...(categories ?? []).map((category) => ({
      url: `${siteUrl}/category/${category.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...(stories ?? []).map((story) => ({
      url: `${siteUrl}/article/${story.slug}`,
      lastModified: new Date(story.updated_at || story.publish_at),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
