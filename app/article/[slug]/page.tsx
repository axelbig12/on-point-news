import Link from "next/link";
import { notFound } from "next/navigation";
import { serverDb } from "@/lib/supabase/server";

export default async function Article({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params; const db=await serverDb();
 const {data:a}=await db.from("articles").select("id,headline,subtitle,body,publish_at,categories(name),authors(name),sources(name,url)").eq("slug",slug).eq("status","published").lte("publish_at",new Date().toISOString()).maybeSingle();
 if(!a) notFound();
 return <main style={{maxWidth:820,margin:"48px auto",padding:24,fontFamily:"Arial,sans-serif",color:"#172334"}}><Link href="/" style={{color:"#c92332",fontWeight:800,textDecoration:"none"}}>← ON POINT NEWS</Link><p style={{marginTop:36,fontSize:11,fontWeight:900,letterSpacing:".15em",color:"#c92332"}}>{(a.categories as any)?.name||"NEWS"}</p><h1 style={{font:"bold clamp(36px,6vw,54px)/1.08 Georgia,serif",letterSpacing:"-.03em"}}>{a.headline}</h1>{a.subtitle&&<p style={{fontSize:21,lineHeight:1.5,color:"#657184"}}>{a.subtitle}</p>}<p style={{fontSize:12,color:"#657184",borderBottom:"1px solid #dce1e7",paddingBottom:18}}>{(a.authors as any)?.name||"On Point News"} · {new Date(a.publish_at).toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"})}</p><div style={{font:"18px/1.85 Georgia,serif",whiteSpace:"pre-wrap"}}>{a.body}</div>{Array.isArray(a.sources)&&a.sources.length>0&&<section style={{marginTop:40,paddingTop:20,borderTop:"2px solid #101f33"}}><h2 style={{font:"bold 22px Georgia,serif"}}>Sources</h2><ul>{a.sources.map((s:any,i:number)=><li key={i} style={{margin:"8px 0"}}>{s.url?<a href={s.url} target="_blank" rel="noreferrer" style={{color:"#c92332"}}>{s.name}</a>:s.name}</li>)}</ul></section>}</main>;
}
