import Link from "next/link";
import { Fragment } from "react";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicDb } from "@/lib/supabase/public";
import ArticleViewTracker from "@/components/article-view-tracker";
import RecipeCard from "@/components/recipe-card";

const siteUrl = "https://on-point-news-7lei.vercel.app";

function videoEmbedUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "youtu.be") { const id = url.pathname.slice(1); return /^[A-Za-z0-9_-]{6,}$/.test(id) ? "https://www.youtube-nocookie.com/embed/" + id : null; }
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = url.searchParams.get("v") || url.pathname.match(/\/embed\/([^/]+)/)?.[1];
      return id && /^[A-Za-z0-9_-]{6,}$/.test(id) ? "https://www.youtube-nocookie.com/embed/" + id : null;
    }
    if (host === "vimeo.com") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id && /^\\d+$/.test(id) ? "https://player.vimeo.com/video/" + id : null;
    }
  } catch {}
  return null;
}

function schemaDuration(value?: string) {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (/^P(?:\\d+Y)?(?:\\d+M)?(?:\\d+D)?(?:T(?:\\d+H)?(?:\\d+M)?(?:\\d+S)?)?$/i.test(trimmed)) return trimmed;
  const units: Record<string, string> = {
    d: "D", day: "D", days: "D",
    h: "H", hr: "H", hrs: "H", hour: "H", hours: "H",
    m: "M", min: "M", mins: "M", minute: "M", minutes: "M",
    s: "S", sec: "S", secs: "S", second: "S", seconds: "S",
  };
  const matches = [...trimmed.matchAll(/(\\d+(?:\.\\d+)?)\\s*(days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\\b/gi)];
  if (!matches.length) return undefined;
  let datePart = "";
  let timePart = "";
  for (const match of matches) {
    const unit = units[match[2].toLowerCase()];
    const valueText = Number(match[1]).toString();
    if (unit === "D") datePart += valueText + "D";
    else timePart += valueText + unit;
  }
  return "P" + datePart + (timePart ? "T" + timePart : "");
}

export const revalidate = 120;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const db = publicDb();
  const { data: story } = await db.from("articles")
    .select("headline,subtitle,slug,seo_title,seo_description,media(path)")
    .eq("slug", slug).eq("status", "published").lte("publish_at", new Date().toISOString()).maybeSingle();
  if (!story) return { title: "Story not found", robots: { index: false, follow: false } };
  const title = story.seo_title || `${story.headline} | On Point News`;
  const description = story.seo_description || story.subtitle || story.headline;
  const metadataMedia = Array.isArray(story.media) ? story.media[0] : story.media;
  const imagePath = (metadataMedia as any)?.path;
  const imageUrl = imagePath
    ? (imagePath.startsWith("http") ? imagePath : new URL(imagePath, siteUrl).toString())
    : `${siteUrl}/article/${story.slug}/opengraph-image`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/article/${story.slug}` },
    openGraph: {
      type: "article",
      url: `${siteUrl}/article/${story.slug}`,
      title,
      description,
      images: [{ url: imageUrl, alt: story.headline }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = publicDb();
  const { data: a } = await db.from("articles")
    .select("id,headline,subtitle,seo_description,body,publish_at,updated_at,slug,category_id,categories(name,slug),authors(name),sources(name,url),media(path,alt,caption,credit)")
    .eq("slug", slug).eq("status", "published").lte("publish_at", new Date().toISOString()).maybeSingle();
  if (!a) notFound();
  const { data: articleAssets } = await db.from("article_media").select("id,asset_type,placement,sort_order,paragraph_index,external_url,caption,media(path,alt,caption,credit)").eq("article_id", a.id).order("sort_order", { ascending: true });
  const supportingAssets = (articleAssets || []) as any[];
  const bodyParagraphs = a.body.split(/\r?\n\s*\r?\n/).filter((paragraph: string) => paragraph.trim());
  const media = (Array.isArray(a.media) ? a.media[0] : a.media) as any;
  const category = (Array.isArray(a.categories) ? a.categories[0] : a.categories) as any;
  const author = (Array.isArray(a.authors) ? a.authors[0] : a.authors) as any;
  const articleUrl = `${siteUrl}/article/${a.slug}`;
  const readingMinutes = Math.max(1, Math.ceil(a.body.trim().split(/\s+/).filter(Boolean).length / 220));
  const { data: relatedStories } = a.category_id
    ? await db.from("articles")
        .select("headline,slug,subtitle,publish_at,media(path,alt,credit)")
        .eq("category_id", a.category_id)
        .eq("status", "published")
        .lte("publish_at", new Date().toISOString())
        .neq("id", a.id)
        .order("publish_at", { ascending: false })
        .limit(3)
    : { data: [] };
  const shareUrl = encodeURIComponent(articleUrl);
  const shareTitle = encodeURIComponent(a.headline);
  const articleImage = media?.path ? (media.path.startsWith("http") ? media.path : new URL(media.path, siteUrl).toString()) : `${siteUrl}/article/${a.slug}/opengraph-image`;
  const { data: recipeRow } = category?.slug === "food-recipes" || category?.slug === "food-drinks"
    ? await db.from("articles").select("recipe_data").eq("id", a.id).maybeSingle()
    : { data: null };
  const recipe = (recipeRow as any)?.recipe_data;
  const articleStructuredData = recipe ? {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: a.headline,
    description: a.seo_description || a.subtitle || a.headline,
    author: { "@type": "Organization", name: author?.name || "On Point News" },
    datePublished: a.publish_at,
    ...(articleImage ? { image: [articleImage] } : {}),
    ...(schemaDuration(recipe.prep_time) ? { prepTime: schemaDuration(recipe.prep_time) } : {}),
    ...(schemaDuration(recipe.cook_time) ? { cookTime: schemaDuration(recipe.cook_time) } : {}),
    ...(schemaDuration(recipe.total_time) ? { totalTime: schemaDuration(recipe.total_time) } : {}),
    ...(recipe.yield ? { recipeYield: recipe.yield } : {}),
    ...(recipe.ingredients?.length ? { recipeIngredient: recipe.ingredients.map((x:any)=>[x.amount??x.quantity,x.unit,x.name].filter(Boolean).join(" ")) } : {}),
    ...(recipe.directions?.length ? { recipeInstructions: recipe.directions.map((text:string)=>({ "@type":"HowToStep", text })) } : {}),
    ...(recipe.nutrition ? { nutrition: { "@type":"NutritionInformation", description: recipe.nutrition } } : {}),
  } : {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: a.headline,
    description: a.seo_description || a.subtitle || a.headline,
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
    <nav aria-label="Breadcrumb" style={{ display:"flex", flexWrap:"wrap", gap:8, alignItems:"center", fontSize:12, color:"#657184" }}>
      <Link href="/" style={{ color:"#c92332", fontWeight:800, textDecoration:"none" }}>ON POINT NEWS</Link>
      <span aria-hidden="true">/</span>
      {category?.slug ? <Link href={`/category/${category.slug}`} style={{ color:"#657184", textDecoration:"none", fontWeight:700 }}>{category.name}</Link> : <span>News</span>}
      <span aria-hidden="true">/</span><span aria-current="page">Article</span>
    </nav>
    <p style={{ marginTop:36, fontSize:11, fontWeight:900, letterSpacing:".15em", color:"#c92332" }}>{category?.name || "NEWS"}</p>
    <h1 style={{ font:"bold clamp(36px,6vw,54px)/1.08 Georgia,serif", letterSpacing:"-.03em" }}>{a.headline}</h1>
    {a.subtitle && <p style={{ fontSize:21, lineHeight:1.5, color:"#657184" }}>{a.subtitle}</p>}
    <p className="article-byline" style={{ fontSize:12, color:"#657184", borderBottom:"1px solid #dce1e7", paddingBottom:18 }}>{author?.name || "On Point News"} · {new Date(a.publish_at).toLocaleDateString("en-US", { month:"long", day:"numeric", year:"numeric" })} · {readingMinutes} min read</p>
    {media?.path && <figure style={{ margin:"28px 0" }}><Image src={media.path} alt={media.alt || a.headline} width={1200} height={800} priority sizes="(max-width: 820px) 100vw, 820px" style={{ width:"100%", height:"auto", maxHeight:560, objectFit:"cover" }} />{(media.caption || media.credit) && <figcaption style={{ fontSize:12, color:"#657184", marginTop:8 }}>{media.caption}{media.credit ? ` · Photo: ${media.credit}` : ""}</figcaption>}</figure>}
    <div className="article-body">{bodyParagraphs.map((paragraph: string, index: number) => <Fragment key={index}><p>{paragraph.trim()}</p>{supportingAssets.filter(asset=>asset.asset_type==="image"&&asset.placement==="inline"&&asset.paragraph_index===index+1).map((asset:any)=>{const photo=Array.isArray(asset.media)?asset.media[0]:asset.media;return photo?.path?<figure key={asset.id} style={{margin:"26px 0"}}><Image src={photo.path} alt={photo.alt||a.headline} width={1000} height={650} sizes="(max-width: 820px) 100vw, 720px" style={{width:"100%",height:"auto",objectFit:"contain"}}/>{(asset.caption||photo.caption||photo.credit)&&<figcaption style={{fontSize:12,color:"#657184",marginTop:7}}>{asset.caption||photo.caption}{photo.credit?" · Photo: "+photo.credit:""}</figcaption>}</figure>:null})}</Fragment>)}</div>
    {supportingAssets.some(asset=>asset.asset_type==="image"&&asset.placement==="gallery")&&<section aria-label="Photo gallery" style={{margin:"34px 0",padding:"20px 0",borderTop:"2px solid #101f33"}}><h2 style={{font:"bold 23px Georgia,serif",margin:"0 0 14px"}}>Photo gallery</h2><div style={{display:"flex",gap:14,overflowX:"auto",scrollSnapType:"x mandatory",paddingBottom:10}}>{supportingAssets.filter(asset=>asset.asset_type==="image"&&asset.placement==="gallery").map((asset:any)=>{const photo=Array.isArray(asset.media)?asset.media[0]:asset.media;return photo?.path?<figure key={asset.id} style={{margin:0,flex:"0 0 min(82%,560px)",scrollSnapAlign:"start"}}><Image src={photo.path} alt={photo.alt||a.headline} width={900} height={600} sizes="(max-width: 700px) 82vw, 560px" style={{width:"100%",height:"auto",aspectRatio:"3/2",objectFit:"cover"}}/>{(asset.caption||photo.caption||photo.credit)&&<figcaption style={{fontSize:12,color:"#657184",marginTop:7}}>{asset.caption||photo.caption}{photo.credit?" · Photo: "+photo.credit:""}</figcaption>}</figure>:null})}</div><p style={{fontSize:11,color:"#657184",margin:"6px 0 0"}}>Swipe or scroll to view more photos.</p></section>}
    {supportingAssets.filter(asset=>asset.asset_type==="video").map((asset:any)=>{const embed=asset.external_url?videoEmbedUrl(asset.external_url):null;return embed?<figure key={asset.id} style={{margin:"34px 0"}}><div style={{position:"relative",width:"100%",aspectRatio:"16/9",background:"#101f33"}}><iframe src={embed} title={asset.caption||"Video accompanying "+a.headline} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen style={{position:"absolute",inset:0,width:"100%",height:"100%",border:0}}/></div>{asset.caption&&<figcaption style={{fontSize:12,color:"#657184",marginTop:7}}>{asset.caption}</figcaption>}</figure>:null})}
    <section aria-label="Share this article" style={{ marginTop:34, padding:"20px 0", borderTop:"1px solid #dce1e7", borderBottom:"1px solid #dce1e7" }}>
      <h2 style={{ font:"bold 17px Arial,sans-serif", margin:"0 0 12px" }}>Share this story</h2>
      <div style={{ display:"flex", flexWrap:"wrap", gap:10 }}>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`} target="_blank" rel="noreferrer" style={{ background:"#101f33", color:"#fff", padding:"10px 14px", borderRadius:5, textDecoration:"none", fontSize:13, fontWeight:700 }}>Facebook</a>
        <a href={`https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareTitle}`} target="_blank" rel="noreferrer" style={{ background:"#101f33", color:"#fff", padding:"10px 14px", borderRadius:5, textDecoration:"none", fontSize:13, fontWeight:700 }}>X</a>
        <a href={`https://wa.me/?text=${shareTitle}%20${shareUrl}`} target="_blank" rel="noreferrer" style={{ background:"#101f33", color:"#fff", padding:"10px 14px", borderRadius:5, textDecoration:"none", fontSize:13, fontWeight:700 }}>WhatsApp</a>
        <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`} target="_blank" rel="noreferrer" style={{ background:"#101f33", color:"#fff", padding:"10px 14px", borderRadius:5, textDecoration:"none", fontSize:13, fontWeight:700 }}>LinkedIn</a>
        <a href={`mailto:?subject=${shareTitle}&body=${shareUrl}`} style={{ background:"#101f33", color:"#fff", padding:"10px 14px", borderRadius:5, textDecoration:"none", fontSize:13, fontWeight:700 }}>Email</a>
      </div>
    </section>
    {Array.isArray(a.sources) && a.sources.length > 0 && <section style={{ marginTop:40, paddingTop:20, borderTop:"2px solid #101f33" }}><h2 style={{ font:"bold 22px Georgia,serif" }}>Sources</h2><ul>{a.sources.map((s:any,i:number)=><li key={i} style={{ margin:"8px 0" }}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer" style={{ color:"#c92332" }}>{s.name}</a> : s.name}</li>)}</ul></section>}
    {Array.isArray(relatedStories) && relatedStories.length > 0 && <section aria-labelledby="related-stories" style={{ marginTop:48, paddingTop:26, borderTop:"3px solid #101f33" }}>
      <p style={{ color:"#c92332", fontSize:10, fontWeight:900, letterSpacing:".16em", margin:0 }}>KEEP READING</p>
      <h2 id="related-stories" style={{ font:"bold 28px Georgia,serif", margin:"8px 0 20px" }}>More from {category?.name || "On Point News"}</h2>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))", gap:18 }}>
        {relatedStories.map((story:any) => <Link key={story.slug} href={`/article/${story.slug}`} style={{ color:"#172334", textDecoration:"none", borderTop:"1px solid #dce1e7", paddingTop:12 }}>
          {story.media?.path && <Image src={story.media.path} alt={story.media.alt || story.headline} width={600} height={338} sizes="(max-width: 700px) 100vw, 33vw" style={{ width:"100%", height:"auto", aspectRatio:"16/9", objectFit:"cover", marginBottom:8 }} />}
          {story.media?.credit && <p style={{ color:"#7a8491", fontSize:10, margin:"0 0 10px" }}>Photo: {story.media.credit}</p>}
          <h3 style={{ font:"bold 19px/1.25 Georgia,serif", margin:"0 0 7px" }}>{story.headline}</h3>
          {story.subtitle && <p style={{ color:"#657184", fontSize:13, lineHeight:1.5, margin:0 }}>{story.subtitle}</p>}
          <p style={{ color:"#657184", fontSize:11, marginTop:10 }}>{new Date(story.publish_at).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" })}</p>
        </Link>)}
      </div>
    </section>}
  </main>;
}