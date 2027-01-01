import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";
import { createDraft } from "../actions";
import AdminImageUpload from "@/components/admin-image-upload";

export default async function NewDraft({searchParams}:{searchParams:Promise<{error?:string}>}) {
  const {error}=await searchParams;
  const {db}=await requireAdmin();
  const {data:categories}=await db.from("categories").select("id,name,parent_id").order("position");
  return <main style={{maxWidth:800,margin:"48px auto",padding:24,fontFamily:"Arial,sans-serif"}}><Link href="/admin" style={{color:"#c92332",fontWeight:800}}>← Newsroom</Link><h1 style={{font:"bold 36px Georgia,serif",color:"#101f33"}}>Create a draft</h1><p style={{color:"#657184"}}>This saves privately. It does not publish your story.</p>{error&&<p role="alert" style={{color:"#a11"}}>{error}</p>}<form action={createDraft} style={{display:"grid",gap:14}}><label>Headline<input name="headline" required style={field}/></label><label>Category<select name="category_id" required style={field}>{categories?.map(c=><option key={c.id} value={c.id}>{c.parent_id ? "↳ " : ""}{c.name}</option>)}</select></label><fieldset style={{border:"1px solid #dce1e7",padding:14,borderRadius:6,display:"grid",gap:12}}><legend style={{fontWeight:800,color:"#101f33",padding:"0 6px"}}>Homepage highlights</legend><label style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" name="is_breaking"/> Mark as Breaking News</label><label style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" name="is_featured"/> Include in Editor's Picks</label><p style={{fontSize:12,color:"#657184",margin:0}}>These labels only affect homepage highlights. A story still needs owner approval and publication before readers can see it.</p></fieldset><label>Story<textarea name="body" required rows={14} style={field}/></label><AdminImageUpload /><button style={button}>Save private draft</button></form></main>;
}
const field={display:"block",width:"100%",padding:12,border:"1px solid #ccd3dc",marginTop:6,borderRadius:4} as const;
const button={padding:14,background:"#101f33",color:"white",border:0,borderRadius:4,fontWeight:800} as const;
