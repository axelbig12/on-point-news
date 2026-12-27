import { createClient } from "@supabase/supabase-js";
import { getArticle as sampleArticle } from "./article";
import { list, type Story } from "./placeholder";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const db = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;

const fields = "id,headline,slug,is_featured,categories!inner(slug,name),authors!inner(name)";

export async function getStories(section: string, count = 3): Promise<Story[]> {
  if (!db) return list(section, count);
  // Trending and most read need view statistics (Phase 7).
  if (section === "trending" || section === "most-read") return [];
  let q = db.from("articles").select(fields).eq("status", "published").lte("publish_at", new Date().toISOString())
    .order("publish_at", { ascending: false }).limit(count);
  if (section === "breaking") q = q.eq("is_breaking", true);
  else if (section === "top") q = q.order("is_featured", { ascending: false });
  else if (section !== "latest") q = q.eq("categories.slug", section);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data as any[]).map((a) => ({ id: a.id, headline: a.headline, category: a.categories.name, byline: a.authors.name, href: `/${a.categories.slug}/${a.slug}` }));
}

export async function getArticle(category: string, slug: string) {
  if (!db) { const s = sampleArticle(category, slug); return s && { ...s, image: null }; }
  const { data: a, error } = await db.from("articles")
    .select("headline,subtitle,body,seo_title,seo_description,publish_at,updated_at,categories!inner(slug,name),authors!inner(name),sources(name),corrections(note),article_tags(tags(name)),media(path,alt,caption,credit)")
    .eq("categories.slug", category).eq("slug", slug).eq("status", "published").lte("publish_at", new Date().toISOString()).maybeSingle<any>();
  if (error) throw new Error(error.message);
  if (!a) return null;
  return {
    image: a.media ? { src: db.storage.from("media").getPublicUrl(a.media.path).data.publicUrl, alt: a.media.alt as string, caption: [a.media.caption, a.media.credit].filter(Boolean).join(" | ") } : null,
    category: a.categories.slug as string, categoryName: a.categories.name as string,
    headline: a.headline as string, subtitle: a.subtitle as string | null,
    seoTitle: (a.seo_title ?? a.headline) as string, seoDescription: (a.seo_description ?? a.subtitle ?? "") as string,
    author: a.authors.name as string, published: a.publish_at as string, updated: a.updated_at as string,
    body: (a.body as string).split(/\n{2,}/),
    tags: a.article_tags.map((t: any) => t.tags.name as string) as string[],
    sources: a.sources.map((s: any) => s.name as string) as string[],
    correction: a.corrections.map((c: any) => c.note).join(" ") as string,
  };
}
