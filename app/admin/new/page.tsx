import Link from "next/link";
import { isPreviewReadOnly, requireAdmin } from "@/lib/supabase/server";
import { createDraft } from "../actions";
import AdminImageUpload from "@/components/admin-image-upload";

export default async function NewDraft({searchParams}:{searchParams:Promise<{error?:string}>}) {
  const {error}=await searchParams;
  const readOnly = isPreviewReadOnly();
  const {db}=await requireAdmin();
  const {data:categories}=await db.from("categories").select("id,name,parent_id").order("position");
  return <main style={{maxWidth:800,margin:"48px auto",padding:24,fontFamily:"Arial,sans-serif"}}><Link href="/admin" style={{color:"#c92332",fontWeight:800}}>← Newsroom</Link><h1 style={{font:"bold 36px Georgia,serif",color:"#101f33"}}>Create a draft</h1><p style={{color:"#657184"}}>This saves privately. It does not publish your story.</p>{readOnly&&<p role="note" style={{padding:12,background:"#fff7e6",color:"#805400",borderRadius:4}}>Preview mode — this draft form is for review only. Saving and uploads are disabled.</p>}{error&&<p role="alert" style={{color:"#a11"}}>{error}</p>}<form action={createDraft} style={{display:"grid",gap:14}}><label>Headline<input name="headline" required style={field}/></label><label>Category<select name="category_id" required style={field}>{categories?.map(c=><option key={c.id} value={c.id}>{c.parent_id ? "↳ " : ""}{c.name}</option>)}</select></label><fieldset style={{border:"1px solid #dce1e7",padding:14,borderRadius:6,display:"grid",gap:12}}><legend style={{fontWeight:800,color:"#101f33",padding:"0 6px"}}>Homepage highlights</legend><label style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" name="is_breaking"/> Mark as Breaking News</label><label style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" name="is_featured"/> Include in Editor's Picks</label><p style={{fontSize:12,color:"#657184",margin:0}}>These labels only affect homepage highlights. A story still needs owner approval and publication before readers can see it.</p></fieldset><label>Story<textarea name="body" required rows={14} style={field}/></label><fieldset style={{border:"1px solid #dce1e7",padding:14,borderRadius:6,display:"grid",gap:12}}>
<legend style={{fontWeight:800,color:"#101f33",padding:"0 6px"}}>Optional recipe / drink card</legend>
<label style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" name="recipe_enabled"/> Include a structured recipe card on this Food article</label>
<p style={{fontSize:12,color:"#657184",margin:0}}>Only check this for a recipe or a drink how-to. Ingredient format: amount | unit | ingredient (one per line). Use a decimal amount for adjustable servings.</p>
<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:10}}>
<label>Prep time<input name="recipe_prep_time" placeholder="10 mins" style={field}/></label>
<label>Cook time<input name="recipe_cook_time" placeholder="15 mins" style={field}/></label>
<label>Total time<input name="recipe_total_time" placeholder="25 mins" style={field}/></label>
<label>Servings<input name="recipe_servings" type="number" min="1" placeholder="4" style={field}/></label>
<label>Yield<input name="recipe_yield" placeholder="4 servings" style={field}/></label>
</div>
<label>Ingredients<textarea name="recipe_ingredients" rows={6} placeholder={"1|cup|all-purpose flour\n0.5|tsp|salt\n2||eggs"} style={field}/></label>
<label>Directions (one step per line)<textarea name="recipe_directions" rows={7} placeholder={"Whisk the dry ingredients.\nAdd wet ingredients and mix until combined."} style={field}/></label>
<label>Cook’s notes<textarea name="recipe_notes" rows={3} style={field}/></label>
<label>Nutrition information<textarea name="recipe_nutrition" rows={2} placeholder="Per serving: ..." style={field}/></label>
</fieldset><AdminImageUpload readOnly={readOnly} /><button disabled={readOnly} style={{...button,opacity:readOnly?0.5:1}}>Save private draft</button></form></main>;
}
const field={display:"block",width:"100%",padding:12,border:"1px solid #ccd3dc",marginTop:6,borderRadius:4} as const;
const button={padding:14,background:"#101f33",color:"white",border:0,borderRadius:4,fontWeight:800} as const;
