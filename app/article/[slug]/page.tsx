import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { serverDb } from "@/lib/supabase/server";
import ArticleViewTracker from "@/components/article-view-tracker";

const siteUrl = "https://on-point-news-7lei.vercel.app";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const db = await serverDb();
  const { data: story } = await db.from("articles")
    .select("headline,subtitle,slug,media(path)")
    .eq("slug", slug).eq("status", "published").lte("publish_at", new Date().toISOString()).maybeSingle();
  if (!story) return { title: "Story not found", robots: { index: false, follow: false } };
  const description = story.subtitle || story.headline;
  const image = (story.media as any)?.path;
  return {
    title: story.headline,
    description,
    alternates: { canonical: `/article/${story.slug}` },
    openGraph: {
      type: "article",
      url: `${siteUrl}/article/${story.slug}`,
      title: story.headline,
      description,
      ...(image ? { images: [{ url: image, alt: story.headline }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: story.headline,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await serverDb();
  const { data: a } = await db.from("articles")
    .select("id,headline,subtitle,body,publish_at,updated_at,slug,categories(name),authors(name),sources(name,url),media(path,alt,caption,credit)")
    .eq("slug", slug).eq("status", "published").lte("publish_at", new Date().toISOString()).maybeSingle();
  if (!a) notFound();
  const media = a.media as any;
  const category = a.categories as any;
  const author = a.authors as any;
  const articleUrl = `${siteUrl}/article/${a.slug}`;
  const articleImage = media?.path ? (media.path.startsWith("http") ? media.path : new URL(media.path, siteUrl).toString()) : undefined;
  const articleStructuredData = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: a.headline,
    description: a.subtitle || a.headline,
    ...(articleImage ? { image: [articleImage] } : {}),
    datePublished: a.publish_at,
    dateModified: a.updated_at && new Date(a.updated_at).getTime() > new Date(a.publish_at).getTime() ? a.updated_at : a.publish_at,
    author: { "@type": "Organization", name: author?.name || "On Point News" },
    publisher: { "@type": "Organization", name: "On Point News", url: siteUrl },
    mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
    ...(category?.name ? { articleSection: category.name } : {}),
    wordCount: a.body.trim().split(/\s+/).filter(Boolean).length,
    articleBody: a.body,
  };
  return <main className="article-shell" style={{ maxWidth:820, margin:"48px auto", padding:24, fontFamily:"Arial,sans-serif", color:"#172334" }}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleStructuredData).replace(/</g, "\\u003c") }} />
    <ArticleViewTracker articleId={a.id} />
    <Link href="/" style={{ color:"#c92332", fontWeight:800, textDecoration:"none" }}>← ON POINT NEWS</Link>
    <p style={{ marginTop:36, fontSize:11, fontWeight:900, letterSpacing:".15em", color:"#c92332" }}>{category?.name || "NEWS"}</p>
    <h1 style={{ font:"bold clamp(36px,6vw,54px)/1.08 Georgia,serif", letterSpacing:"-.03em" }}>{a.headline}</h1>
    {a.subtitle && <p style={{ fontSize:21, lineHeight:1.5, color:"#657184" }}>{a.subtitle}</p>}
    <p style={{ fontSize:12, color:"#657184", borderBottom:"1px solid #dce1e7", paddingBottom:18 }}>{author?.name || "On Point News"} · {new Date(a.publish_at).toLocaleDateString("en-US", { month:"long", day:"numeric", year:"numeric" })}</p>
    {media?.path && <figure style={{ margin:"28px 0" }}><img src={media.path} alt={media.alt || a.headline} style={{ width:"100%", height:"auto", maxHeight:560, objectFit:"cover" }} />{(media.caption || media.credit) && <figcaption style={{ fontSize:12, color:"#657184", marginTop:8 }}>{media.caption}{media.credit ? ` · Photo: ${media.credit}` : ""}</figcaption>}</figure>}
    <div style={{ font:"18px/1.85 Georgia,serif", whiteSpace:"pre-wrap" }}>{a.body}</div>
    {Array.isArray(a.sources) && a.sources.length > 0 && <section style={{ marginTop:40, paddingTop:20, borderTop:"2px solid #101f33" }}><h2 style={{ font:"bold 22px Georgia,serif" }}>Sources</h2><ul>{a.sources.map((s:any,i:number)=><li key={i} style={{ margin:"8px 0" }}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer" style={{ color:"#c92332" }}>{s.name}</a> : s.name}</li>)}</ul></section>}
  </main>;
}