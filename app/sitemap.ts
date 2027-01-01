import type { MetadataRoute } from "next";
import { publicDb } from "@/lib/supabase/public";

const siteUrl = "https://on-point-news-7lei.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const homepage: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "hourly", priority: 1 },
  ];

  try {
    const now = new Date().toISOString();
    const db = publicDb();
    const [{ data: categories, error: categoriesError }, { data: stories, error: storiesError }] =
      await Promise.all([
        db.from("categories").select("slug"),
        db.from("articles")
          .select("slug,publish_at,updated_at")
          .eq("status", "published")
          .lte("publish_at", now)
          .order("publish_at", { ascending: false })
          .limit(5000),
      ]);

    if (categoriesError) console.error("Sitemap category query failed:", categoriesError.message);
    if (storiesError) console.error("Sitemap article query failed:", storiesError.message);

    return [
      ...homepage,
      ...(categories ?? []).map((category) => ({
        url: `${siteUrl}/category/${category.slug}`,
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
      ...(stories ?? []).map((story) => ({
        url: `${siteUrl}/article/${story.slug}`,
        lastModified: new Date(Math.max(new Date(story.publish_at).getTime(), new Date(story.updated_at || story.publish_at).getTime())),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
    ];
  } catch (error) {
    console.error("Sitemap data unavailable; returning homepage only:", error);
    return homepage;
  }
}
