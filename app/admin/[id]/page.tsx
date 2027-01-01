import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/server";
import { approveArticle, deletePublishedArticle, publishArticle, saveDraft } from "../actions";
import DeletePublishedArticleButton from "@/components/delete-published-article-button";
import AdminImageUpload from "@/components/admin-image-upload";
import ArticleMediaManager from "@/components/article-media-manager";

export default async function EditArticle({params,searchParams}:{params:Promise<{id:string}>,searchParams:Promise<{error?:string,saved?:string,approved?:string}>}) {
  const {id}=await params; const {error,saved,approved}=await searchParams;
  const readOnly = process.env.VERCEL_ENV === "preview";
  const {db}=await requireAdmin();
  const [{data:article},{data:categories},{data:allMedia},{data:linkedImages},{data:articleAssets}]=await Promise.all([
    db.from("articles").select("id,headline,subtitle,body,category_id,status,image_id,is_breaking,is_featured,media(path,alt,description,caption,credit)").eq("id",id).maybeSingle(),
    db.from("categories").select("id,name,parent_id").order("position"),
    db.from("media").select("id,path,alt,description,caption,credit,license").limit(100),
    db.from("articles").select("image_id").not("image_id","is",null),
    db.from("article_media").select("id,media_id,asset_type,placement,sort_order,paragraph_index,external_url,caption,media(id,path,alt,caption,description,credit)").eq("article_id",id).order("sort_order")
  ]);
  if(!article) notFound();
  const {data:recipeRow}=await db.from("articles").select("recipe_data").eq("id",id).maybeSingle();
  const recipeData=(recipeRow as any)?.recipe_data;
  const published=article.status==="published";
  const approvedStatus=article.status==="approved";
  const linkedIds=new Set([...(linkedImages||[]).map((row:any)=>row.image_id),...(articleAssets||[]).map((row:any)=>row.media_id)].filter(Boolean));
  const words=article.headline.toLowerCase().match(/[a-z0-9]{4,}/g)||[];
  const suggestions=(allMedia||[]).filter((item:any)=>!linkedIds.has(item.id)).map((item:any)=>({item,score:words.reduce((score,word)=>score+([item.alt,item.caption,item.description].some((value:any)=>String(value||"").toLowerCase().includes(word))?1:0),0)})).filter((entry:any)=>entry.score>0).sort((a:any,b:any)=>b.score-a.score).slice(0,6).map((entry:any)=>entry.item);
  return <main style={{maxWidth:850,margin:"48px auto",padding:24,fontFamily:"Arial,sans-serif"}}><Link href="/admin" style={{color:"#c92332",fontWeight:800}}>← Newsroom</Link><h1 style={{font:"bold 36px Georgia,serif",color:"#101f33"}}>Review story</h1>{readOnly&&<p role="note" style={{padding:12,background:"#fff7e6",color:"#805400",borderRadius:4}}>Preview mode — production article data is displayed read-only. Saving, approving, publishing, deleting, and image changes are disabled.</p>}<p style={{color:"#657184"}}>Status: <strong>{article.status.replace("_"," ")}</strong></p>{error&&<p role="alert" style={{color:"#a11"}}>{error}</p>}{saved&&<p style={{color:"#16713b"}}>{published?"Published article updated.":"Draft saved."}</p>}{approved&&<p role="status" style={{color:"#16713b"}}>Article approved. It remains private until you explicitly publish it.</p>}<form action={saveDraft} style={{display:"grid",gap:14}}><input type="hidden" name="id" value={id}/><label>Headline<input name="headline" defaultValue={article.headline} required style={field}/></label><label>Subtitle<input name="subtitle" defaultValue={article.subtitle||""} style={field}/></label><label>Category<select name="category_id" defaultValue={article.category_id} style={field}>{categories?.map(c=><option key={c.id} value={c.id}>{c.parent_id ? "↳ " : ""}{c.name}</option>)}</select></label><fieldset style={{border:"1px solid #dce1e7",padding:14,borderRadius:6,display:"grid",gap:12}}><legend style={{fontWeight:800,color:"#101f33",padding:"0 6px"}}>Homepage highlights</legend><label style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" name="is_breaking" defaultChecked={article.is_breaking}/> Mark as Breaking News</label><label style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" name="is_featured" defaultChecked={article.is_featured}/> Include in Editor's Picks</label><p style={{fontSize:12,color:"#657184",margin:0}}>These labels only affect homepage highlights. A story still needs owner approval and publication before readers can see it.</p></fieldset><label>Story<textarea name="body" defaultValue={article.body} rows={16} required style={field}/></label><fieldset style={{border:"1px solid #dce1e7",padding:14,borderRadius:6,display:"grid",gap:12}}>
<legend style={{fontWeight:800,color:"#101f33",padding:"0 6px"}}>Optional recipe / drink card</legend>
<label style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" name="recipe_enabled" defaultChecked={!!recipeData}/> Include a structured recipe card on this Food article</label>
<p style={{fontSize:12,color:"#657184",margin:0}}>Only use for recipe and drink how-to stories. Ingredient format: amount | unit | ingredient (one per line). Use decimal amounts for adjustable servings.</p>
<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:10}}>
<label>Prep time<input name="recipe_prep_time" defaultValue={recipeData?.prep_time||""} placeholder="10 mins" style={field}/></label>
<label>Cook time<input name="recipe_cook_time" defaultValue={recipeData?.cook_time||""} placeholder="15 mins" style={field}/></label>
<label>Total time<input name="recipe_total_time" defaultValue={recipeData?.total_time||""} placeholder="25 mins" style={field}/></label>
<label>Servings<input name="recipe_servings" type="number" min="1" defaultValue={recipeData?.servings||""} placeholder="4" style={field}/></label>
<label>Yield<input name="recipe_yield" defaultValue={recipeData?.yield||""} placeholder="4 servings" style={field}/></label>
</div>
<label>Ingredients<textarea name="recipe_ingredients" rows={6} defaultValue={(recipeData?.ingredients||[]).map((x:any)=>[x.amount??x.quantity??"",x.unit||"",x.name].join("|")).join("\n")} placeholder={"1|cup|all-purpose flour\n0.5|tsp|salt"} style={field}/></label>
<label>Directions (one step per line)<textarea name="recipe_directions" rows={7} defaultValue={(recipeData?.directions||[]).join("\n")} style={field}/></label>
<label>Cook’s notes<textarea name="recipe_notes" rows={3} defaultValue={recipeData?.notes||""} style={field}/></label>
<label>Nutrition information<textarea name="recipe_nutrition" rows={2} defaultValue={recipeData?.nutrition||""} placeholder="Per serving: ..." style={field}/></label>
</fieldset><AdminImageUpload articleId={article.id} initialImageId={article.image_id} initialImage={Array.isArray(article.media)?article.media[0]:article.media} availableMedia={suggestions} readOnly={readOnly} />
{!published && <ArticleMediaManager articleId={article.id} assets={(articleAssets||[]) as any[]} suggestions={suggestions} readOnly={readOnly} />}
{published && <section style={{marginTop:24,border:"1px solid #dce1e7",padding:14,borderRadius:6}}><h2 style={{font:"bold 22px Georgia,serif",marginTop:0}}>Supporting media</h2><p style={{color:"#657184",fontSize:13}}>This published article is protected from media edits unless you explicitly request a change.</p>{(articleAssets||[]).length} supporting assets attached.</section>}<button disabled={readOnly} style={{...button,opacity:readOnly?0.5:1}}>{published ? "Save changes to published article" : "Save article details"}</button></form>{published&&<section style={{marginTop:34,borderTop:"1px solid #ead0d3",paddingTop:20}}><h2 style={{font:"bold 22px Georgia,serif",color:"#8f1d2c"}}>Danger zone</h2><p style={{color:"#657184"}}>Deleting removes this article and its linked editorial records. This cannot be undone.</p>{!readOnly ? <DeletePublishedArticleButton articleId={id} action={deletePublishedArticle} /> : <p style={{color:"#805400"}}>Deletion is disabled in preview mode.</p>}</section>}{!published&&<section style={{marginTop:34,borderTop:"3px solid #c92332",paddingTop:20}}><h2 style={{font:"bold 25px Georgia,serif"}}>Editorial approval & publication</h2>{approvedStatus?<><p style={{color:"#16713b"}}>✓ This article is approved and remains private. Publishing is a separate action.</p><form action={publishArticle} style={{display:"grid",gap:12}}><input type="hidden" name="id" value={id}/><button disabled={readOnly} style={{...button,background:"#c92332",opacity:readOnly?0.5:1}}>Publish article</button></form></>:<><p style={{color:"#657184"}}>Approve this story when editorial checks are complete. Approval does not publish it.</p><form action={approveArticle} style={{display:"grid",gap:12}}><input type="hidden" name="id" value={id}/><label><input type="checkbox" name="check_sources" required/> Sources verified</label><label><input type="checkbox" name="check_facts" required/> Facts and claims checked</label><label><input type="checkbox" name="check_rights" required/> Image rights and credits checked</label><label>Sources (one URL or source per line)<textarea name="sources" rows={4} required style={field}/></label><button disabled={readOnly} style={{...button,background:"#17643a",opacity:readOnly?0.5:1}}>Approve article (keep unpublished)</button></form></>}</section>}</main>;
}
const field={display:"block",width:"100%",padding:12,border:"1px solid #ccd3dc",marginTop:6,borderRadius:4} as const;
const button={padding:14,background:"#101f33",color:"white",border:0,borderRadius:4,fontWeight:800} as const;
