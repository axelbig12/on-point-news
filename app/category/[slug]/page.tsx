import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicDb } from "@/lib/supabase/public";

const siteUrl = "https://on-point-news-7lei.vercel.app";
export const revalidate = 120;

const browseTopics: Record<string, string[]> = {
  "food-drinks": ["🍸 Cocktails", "🍹 Mocktails", "☕ Coffee Drinks", "🍵 Tea Drinks", "🥤 Smoothies & Shakes", "🍋 Lemonade & Juice", "🎉 Punch & Party Drinks", "🎄 Seasonal Drinks"],
  "food-recipes": ["🍳 Breakfast & Brunch", "🥑 Appetizers", "🍽️ Main Dishes", "🍝 Pasta & Noodles", "🥗 Salads", "🍲 Soups & Stews", "🍰 Desserts", "⚡ Quick & Easy"],
};
const descriptions: Record<string, string> = {
  food: "Good food, great places and stories worth savoring. Explore recipes, drinks, culinary traditions and restaurant guides.",
  "food-recipes": "Find inspiration for every meal, from easy weeknight favorites to memorable dishes worth sharing.",
  "food-drinks": "Discover drinks for every occasion, from cocktails and mocktails to coffee, tea, smoothies and refreshing seasonal favorites.",
};

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata> {
  const {slug}=await params;
  const db=publicDb();
  const {data:category}=await db.from("categories").select("name,slug").eq("slug",slug).maybeSingle();
  if(!category) return {title:"Category not found",robots:{index:false,follow:false}};
  const description=descriptions[slug] || ("Latest editor-approved " + category.name + " news, reporting and analysis from On Point News.");
  return {title:category.name + " | On Point News",description,alternates:{canonical:"/category/" + category.slug},openGraph:{type:"website",url:siteUrl + "/category/" + category.slug,title:category.name + " | On Point News",description},twitter:{card:"summary",title:category.name + " | On Point News",description}};
}

export default async function CategoryPage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  const db=publicDb();
  const {data:category}=await db.from("categories").select("id,name,slug,parent_id").eq("slug",slug).maybeSingle();
  if(!category) notFound();
  const {data:children}=await db.from("categories").select("id,name,slug").eq("parent_id",category.id).order("position");
  const categoryIds=[category.id,...(children||[]).map((item:any)=>item.id)];
  const {data:stories,error}=await db.from("articles")
    .select("id,headline,subtitle,slug,publish_at,category_id,categories(name,slug),authors(name),media(path,alt,credit)")
    .in("category_id",categoryIds).eq("status","published").lte("publish_at",new Date().toISOString())
    .order("publish_at",{ascending:false}).limit(60);
  if(error) throw new Error("Unable to load category stories.");
  const food=slug==="food";
  const foodChild=slug==="food-recipes" || slug==="food-drinks";
  const topics=browseTopics[slug] || [];
  const description=descriptions[slug] || ("The latest editor-approved reporting in " + category.name + ".");
  const featured=foodChild && stories?.length ? stories[0] : null;
  const remaining=featured ? stories!.slice(1) : stories || [];
  const sectionName=slug==="food-drinks"?"Explore Drinks":slug==="food-recipes"?"Explore Recipes":food?"Latest from Food":"Latest " + category.name + " stories";

  return <main className="category-page" style={{maxWidth:1180,margin:"auto",padding:"0 24px",fontFamily:"Arial,Helvetica,sans-serif",color:"#172334"}}>
    <div style={{padding:"14px 0",borderBottom:"1px solid #dce1e7"}}><Link href="/" style={{fontSize:12,fontWeight:800,color:"#c92332",textDecoration:"none"}}>← ON POINT NEWS</Link></div>
    <header style={{textAlign:"left",padding:"42px 0 24px",borderBottom:"3px solid #101f33"}}>
      <span style={{fontSize:10,fontWeight:900,letterSpacing:".16em",color:"#c92332"}}>ON POINT NEWS · {food || foodChild ? "LIFESTYLE / FOOD" : "CATEGORY"}</span>
      <h1 style={{font:"bold clamp(38px,5vw,58px)/1.05 Georgia,serif",margin:"12px 0"}}>{category.name}</h1>
      <p style={{color:"#657184",lineHeight:1.7,margin:0,maxWidth:760}}>{description}</p>
    </header>

    {!!children?.length&&<section style={{padding:"25px 0",borderBottom:"1px solid #dce1e7"}}>
      <h2 style={{font:"bold 24px Georgia,serif",margin:"0 0 14px"}}>What are you in the mood for? 🍴</h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>
        {children.map((child:any)=><Link key={child.id} href={"/category/"+child.slug} style={{padding:"22px 18px",background:"#f3f5f7",borderLeft:"4px solid #c92332",color:"#172334",fontWeight:800,textDecoration:"none",fontSize:20}}><span style={{fontSize:25,display:"block",marginBottom:9}}>{child.slug==="food-drinks"?"🥤":"🍳"}</span>{child.name} <span style={{float:"right",color:"#c92332"}}>↗</span><span style={{display:"block",fontSize:12,fontWeight:400,color:"#657184",marginTop:7}}>{child.slug==="food-drinks"?"Sip, stir and discover something refreshing.":"Find your next favorite meal, snack or sweet treat."}</span><span style={{display:"inline-block",marginTop:15,fontSize:10,letterSpacing:".1em",color:"#c92332"}}>LET’S EXPLORE →</span></Link>)}
      </div>
    </section>}

    {!!topics.length&&<section style={{padding:"26px 0 24px",borderBottom:"1px solid #dce1e7"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",gap:12,flexWrap:"wrap"}}>
        <h2 style={{font:"bold 24px Georgia,serif",margin:"0 0 14px"}}>Browse {category.name} by craving 😋</h2>
        <span style={{fontSize:10,fontWeight:800,letterSpacing:".12em",color:"#657184"}}>FIND YOUR NEXT FAVORITE</span>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))",gap:9}}>
        {topics.map((topic)=><span key={topic} style={{padding:"13px 14px",background:"#fff8f8",border:"1px solid #f0dfe1",borderRadius:8,fontSize:13,fontWeight:800,color:"#172334"}}>{topic}</span>)}
      </div>
    </section>}

    {featured&&<section style={{padding:"28px 0 34px",borderBottom:"1px solid #dce1e7"}}>
      <div style={{fontSize:10,fontWeight:900,letterSpacing:".15em",color:"#c92332",marginBottom:14}}>FEATURED {category.name.toUpperCase()}</div>
      <article className="food-featured-layout" style={{display:"grid",gridTemplateColumns:"minmax(0,1.35fr) minmax(260px,1fr)",gap:28,alignItems:"center"}}>
        {featured.media?.[0]?.path&&<Link href={"/article/"+featured.slug}><Image src={featured.media[0].path} alt={featured.media[0].alt||featured.headline} width={960} height={540} sizes="(max-width: 700px) 100vw, 60vw" style={{width:"100%",height:"auto",aspectRatio:"16/9",objectFit:"cover"}}/></Link>}
        <div>
          <h2 style={{font:"bold clamp(27px,3vw,38px)/1.12 Georgia,serif",margin:"0 0 12px"}}><Link href={"/article/"+featured.slug} style={{color:"#172334",textDecoration:"none"}}>{featured.headline}</Link></h2>
          {featured.subtitle&&<p style={{color:"#657184",lineHeight:1.7}}>{featured.subtitle}</p>}
          <p style={{fontSize:11,color:"#657184"}}>{featured.authors?.[0]?.name||"On Point News"} · {new Date(featured.publish_at).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</p>
          <Link href={"/article/"+featured.slug} style={{fontSize:12,fontWeight:900,color:"#c92332",textDecoration:"none"}}>READ STORY →</Link>
        </div>
      </article>
    </section>}

    <section id="explore" style={{padding:"28px 0"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",borderBottom:"1px solid #dce1e7",paddingBottom:14}}>
        <h2 style={{font:"bold 27px Georgia,serif",margin:0}}>{sectionName}</h2><Link href="/" style={{fontSize:12,fontWeight:800,color:"#101f33",textDecoration:"none"}}>ALL NEWS →</Link>
      </div>
      {remaining.length?<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))",borderLeft:"1px solid #dce1e7",borderTop:"1px solid #dce1e7",marginTop:18}}>
        {remaining.map((story:any)=><article key={story.id} style={{padding:20,borderRight:"1px solid #dce1e7",borderBottom:"1px solid #dce1e7"}}>
          {story.media?.[0]?.path&&<Link href={"/article/"+story.slug}><Image src={story.media[0].path} alt={story.media[0].alt||story.headline} width={640} height={360} sizes="(max-width: 768px) 100vw, 33vw" style={{width:"100%",height:"auto",aspectRatio:"16/9",objectFit:"cover",marginBottom:8}}/></Link>}
          {food&&<Link href={"/category/"+story.categories?.[0]?.slug} style={{fontSize:10,fontWeight:900,color:"#c92332",textDecoration:"none"}}>{story.categories?.[0]?.name||"FOOD"}</Link>}
          {story.media?.[0]?.credit&&<p style={{fontSize:10,color:"#7a8491",margin:"0 0 10px"}}>Photo: {story.media[0].credit}</p>}
          <h3 style={{font:"bold 22px/1.2 Georgia,serif",margin:"8px 0 12px"}}><Link href={"/article/"+story.slug} style={{color:"#172334",textDecoration:"none"}}>{story.headline}</Link></h3>
          {story.subtitle&&<p style={{fontSize:14,color:"#657184",lineHeight:1.6}}>{story.subtitle}</p>}
          <p style={{fontSize:11,color:"#657184"}}>{story.authors?.[0]?.name||"On Point News"} · {new Date(story.publish_at).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</p>
          <Link href={"/article/"+story.slug} style={{fontSize:12,fontWeight:800,color:"#c92332",textDecoration:"none"}}>READ STORY →</Link>
        </article>)}
      </div>:<div style={{marginTop:18,padding:28,background:"#f3f5f7",borderLeft:"4px solid #c92332"}}>
        <h3 style={{font:"bold 23px Georgia,serif",margin:"0 0 8px"}}>{food?"Our Food desk is getting ready.":foodChild?"More " + category.name.toLowerCase() + " are coming soon.":"No published stories in this category yet."}</h3>
        <p style={{color:"#657184",lineHeight:1.7,margin:0}}>{food?"Explore Recipes and Drinks above. New food coverage will appear here after editorial approval.":foodChild?"This page is ready for editor-approved recipes, drink guides and recommendations. New stories will appear here automatically after publication.":"When a story in this category is approved and published, it will appear here automatically."}</p>
      </div>}
    </section>
    <footer style={{padding:"24px 0",borderTop:"1px solid #dce1e7",fontSize:11,color:"#657184"}}>© 2027 On Point News. The News. Straight to the Point.</footer>
  </main>;
}
