import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/server";
import { deletePublishedArticle, publishArticle, saveDraft } from "../actions";
import DeletePublishedArticleButton from "@/components/delete-published-article-button";
import AdminImageUpload from "@/components/admin-image-upload";

export default async function EditArticle({params,searchParams}:{params:Promise<{id:string}>,searchParams:Promise<{error?:string,saved?:string}>}) {
  const {id}=await params; const {error,saved}=await searchParams;
  const {db}=await requireAdmin();
  const [{data:article},{data:categories}]=await Promise.all([
    db.from("articles").select("id,headline,subtitle,body,category_id,status,image_id,media(path,alt,caption,credit)").eq("id",id).maybeSingle(),
    db.from("categories").select("id,name").order("position")
  ]);
  if(!article) notFound();
  const published=article.status==="published";
  return <main style={{maxWidth:850,margin:"48px auto",padding:24,fontFamily:"Arial,sans-serif"}}><Link href="/admin" style={{color:"#c92332",fontWeight:800}}>← Newsroom</Link><h1 style={{font:"bold 36px Georgia,serif",color:"#101f33"}}>Review story</h1><p style={{color:"#657184"}}>Status: <strong>{article.status.replace("_"," ")}</strong></p>{error&&<p role="alert" style={{color:"#a11"}}>{error}</p>}{saved&&<p style={{color:"#16713b"}}>{published?"Published article updated.":"Draft saved."}</p>}<form action={saveDraft} style={{display:"grid",gap:14}}><input type="hidden" name="id" value={id}/><label>Headline<input name="headline" defaultValue={article.headline} required style={field}/></label><label>Subtitle<input name="subtitle" defaultValue={article.subtitle||""} style={field}/></label><label>Category<select name="category_id" defaultValue={article.category_id} style={field}>{categories?.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Story<textarea name="body" defaultValue={article.body} rows={16} required style={field}/></label><AdminImageUpload initialImageId={article.image_id} initialImage={Array.isArray(article.media)?article.media[0]:article.media} /><button style={button}>{published ? "Save changes to published article" : "Save as private draft"}</button></form>{published&&<section style={{marginTop:34,borderTop:"1px solid #ead0d3",paddingTop:20}}><h2 style={{font:"bold 22px Georgia,serif",color:"#8f1d2c"}}>Danger zone</h2><p style={{color:"#657184"}}>Deleting removes this article and its linked editorial records. This cannot be undone.</p><DeletePublishedArticleButton articleId={id} action={deletePublishedArticle} /></section>}{!published&&<section style={{marginTop:34,borderTop:"3px solid #c92332",paddingTop:20}}><h2 style={{font:"bold 25px Georgia,serif"}}>Owner approval & publication</h2><p style={{color:"#657184"}}>Only your admin account can publish. Complete every check and include at least one source.</p><form action={publishArticle} style={{display:"grid",gap:12}}><input type="hidden" name="id" value={id}/><label><input type="checkbox" name="check_sources" required/> Sources verified</label><label><input type="checkbox" name="check_facts" required/> Facts and claims checked</label><label><input type="checkbox" name="check_rights" required/> Image rights and credits checked</label><label>Sources (one URL or source per line)<textarea name="sources" rows={4} required style={field}/></label><button style={{...button,background:"#c92332"}}>Approve & publish this article</button></form></section>}</main>;
}
const field={display:"block",width:"100%",padding:12,border:"1px solid #ccd3dc",marginTop:6,borderRadius:4} as const;
const button={padding:14,background:"#101f33",color:"white",border:0,borderRadius:4,fontWeight:800} as const;
