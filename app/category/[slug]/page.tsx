import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicDb } from "@/lib/supabase/public";

const siteUrl = "https://on-point-news-7lei.vercel.app";
export const revalidate = 120;

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata> {
  const {slug}=await params;
  const db=publicDb();
  const {data:category}=await db.from("categories").select("name,slug").eq("slug",slug).maybeSingle();
  if(!category) return {title:"Category not found",robots:{index:false,follow:false}};
  const description=slug==="food"
    ? "Recipes, wine and whiskey guides, food culture, restaurant recommendations and culinary news from On Point News."
    : `Latest editor-approved ${category.name} news, reporting and analysis from On Point News.`;
  return {title:slug==="food"?"Food":`${category.name} News`,description,alternates:{canonical:`/category/${category.slug}`},openGraph:{type:"website",url:`${siteUrl}/category/${category.slug}`,title:`${category.name} | On Point News`,description},twitter:{card:"summary",title:`${category.name} | On Point News`,description}};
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
  return <main className="category-page" style={{maxWidth:1180,margin:"auto",padding:"0 24px",fontFamily:"Arial,Helvetica,sans-serif",color:"#172334"}}>
    <div style={{padding:"14px 0",borderBottom:"1px solid #dce1e7"}}><Link href="/" style={{fontSize:12,fontWeight:800,color:"#c92332",textDecoration:"none"}}>← ON POINT NEWS</Link></div>
    <header style={{textAlign:"left",padding:"42px 0 24px",borderBottom:"3px solid #101f33"}}>
      <span style={{fontSize:10,fontWeight:900,letterSpacing:".16em",color:"#c92332"}}>ON POINT NEWS · {food?"LIFESTYLE":"CATEGORY"}</span>
      <h1 style={{font:"bold clamp(38px,5vw,58px)/1.05 Georgia,serif",margin:"12px 0"}}>{category.name}</h1>
      <p style={{color:"#657184",lineHeight:1.7,margin:0}}>{food?"Good food, great places and stories worth savoring. Explore recipes, drinks, culinary traditions and restaurant guides.":`The latest editor-approved reporting in ${category.name}.`}</p>
    </header>
    {!!children?.length&&<section style={{padding:"25px 0",borderBottom:"1px solid #dce1e7"}}>
      <h2 style={{font:"bold 24px Georgia,serif",margin:"0 0 14px"}}>{food?"Explore Food":"Explore this section"}</h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:10}}>
        {children.map((child:any)=><Link key={child.id} href={"/category/"+child.slug} style={{padding:"16px",background:"#f3f5f7",borderLeft:"3px solid #c92332",color:"#172334",fontWeight:800,textDecoration:"none"}}>{child.name} <span style={{float:"right",color:"#c92332"}}>↗</span></Link>)}
      </div>
    </section>}
    <section style={{padding:"26px 0"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",borderBottom:"1px solid #dce1e7",paddingBottom:14}}>
        <h2 style={{font:"bold 27px Georgia,serif",margin:0}}>{food?"Latest from Food":`Latest ${category.name} stories`}</h2><Link href="/" style={{fontSize:12,fontWeight:800,color:"#101f33",textDecoration:"none"}}>ALL NEWS →</Link>
      </div>
      {stories?.length?<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",borderLeft:"1px solid #dce1e7",borderTop:"1px solid #dce1e7",marginTop:18}}>
        {stories.map((story:any)=><article key={story.id} style={{padding:22,borderRight:"1px solid #dce1e7",borderBottom:"1px solid #dce1e7"}}>
          {story.media?.path&&<Image src={story.media.path} alt={story.media.alt||story.headline} width={640} height={360} sizes="(max-width: 768px) 100vw, 33vw" style={{width:"100%",height:"auto",aspectRatio:"16/9",objectFit:"cover",marginBottom:8}}/>}
          {food&&<Link href={"/category/"+story.categories?.slug} style={{fontSize:10,fontWeight:900,color:"#c92332",textDecoration:"none"}}>{story.categories?.name||"FOOD"}</Link>}
          {story.media?.credit&&<p style={{fontSize:10,color:"#7a8491",margin:"0 0 10px"}}>Photo: {story.media.credit}</p>}
          <h3 style={{font:"bold 23px/1.2 Georgia,serif",margin:"8px 0 12px"}}><Link href={"/article/"+story.slug} style={{color:"#172334",textDecoration:"none"}}>{story.headline}</Link></h3>
          {story.subtitle&&<p style={{fontSize:14,color:"#657184",lineHeight:1.6}}>{story.subtitle}</p>}
          <p style={{fontSize:11,color:"#657184"}}>{story.authors?.name||"On Point News"} · {new Date(story.publish_at).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</p>
          <Link href={"/article/"+story.slug} style={{fontSize:12,fontWeight:800,color:"#c92332",textDecoration:"none"}}>READ STORY →</Link>
        </article>)}
      </div>:<div style={{marginTop:18,padding:28,background:"#f3f5f7",borderLeft:"4px solid #c92332"}}>
        <h3 style={{font:"bold 23px Georgia,serif",margin:"0 0 8px"}}>{food?"Our Food desk is getting ready.":"No published stories in this category yet."}</h3>
        <p style={{color:"#657184",lineHeight:1.7,margin:0}}>{food?"Explore the sections above. New recipes, guides and restaurant coverage will appear here after editorial approval.":"When a story in this category is approved and published, it will appear here automatically."}</p>
      </div>}
    </section>
    <footer style={{padding:"24px 0",borderTop:"1px solid #dce1e7",fontSize:11,color:"#657184"}}>© 2027 On Point News. The News. Straight to the Point.</footer>
  </main>;
}
