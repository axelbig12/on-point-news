import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";
import { createCategory } from "../actions";

export default async function ManageCategories({searchParams}:{searchParams:Promise<{created?:string,error?:string}>}) {
  const params=await searchParams;
  const {db}=await requireAdmin();
  const {data:categories,error}=await db.from("categories").select("id,name,slug,position,parent_id").order("position");
  return (
    <main style={{maxWidth:850,margin:"48px auto",padding:24,fontFamily:"Arial,sans-serif",color:"#172334"}}>
      <Link href="/admin" style={{color:"#c92332",fontWeight:800,textDecoration:"none"}}>← Newsroom</Link>
      <h1 style={{font:"bold 36px Georgia,serif",color:"#101f33",margin:"18px 0 8px"}}>Manage categories</h1>
      <p style={{color:"#657184",lineHeight:1.7}}>Add coverage areas. New categories appear automatically in the website navigation.</p>
      {params.created&&<p role="status" style={{background:"#e9f7ee",padding:12,color:"#185b37"}}>Category created successfully.</p>}
      {(params.error||error)&&<p role="alert" style={{background:"#fff1f2",padding:12,color:"#8f1d2c"}}>{params.error||error?.message}</p>}
      <form action={createCategory} style={{display:"flex",gap:10,alignItems:"end",flexWrap:"wrap",padding:"20px 0",borderTop:"3px solid #101f33",borderBottom:"1px solid #dce1e7"}}>
        <label style={{flex:"1 1 240px",fontWeight:800,fontSize:13}}>New category name<input name="name" maxLength={40} required placeholder="e.g. Science" style={{display:"block",width:"100%",padding:12,border:"1px solid #ccd3dc",borderRadius:4,marginTop:7}}/></label><label style={{flex:"1 1 220px",fontWeight:800,fontSize:13}}>Parent category<select name="parent_id" defaultValue="" style={{display:"block",width:"100%",padding:12,border:"1px solid #ccd3dc",borderRadius:4,marginTop:7}}><option value="">Top-level category</option>{(categories||[]).filter((c:any)=>!c.parent_id).map((c:any)=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <button type="submit" style={{padding:"13px 18px",background:"#c92332",color:"#fff",border:0,borderRadius:4,fontWeight:900}}>Add category</button>
      </form>
      <section style={{marginTop:24}}>
        <h2 style={{font:"bold 23px Georgia,serif"}}>Current categories</h2>
        <div style={{borderTop:"1px solid #dce1e7"}}>
          {(categories||[]).filter((category:any)=>!category.parent_id).map((parent:any)=>(
            <div key={parent.id}>
              <div style={{display:"flex",justifyContent:"space-between",gap:12,padding:"14px 4px",borderBottom:"1px solid #dce1e7"}}>
                <strong>{parent.name}</strong><span style={{color:"#657184",fontSize:12}}>/category/{parent.slug}</span>
              </div>
              {(categories||[]).filter((child:any)=>child.parent_id===parent.id).map((child:any)=>(
                <div key={child.id} style={{display:"flex",justifyContent:"space-between",gap:12,padding:"12px 4px 12px 24px",borderBottom:"1px solid #dce1e7",background:"#f8f9fb"}}>
                  <strong style={{fontWeight:600}}>↳ {child.name}</strong><span style={{color:"#657184",fontSize:12}}>/category/{child.slug}</span>
                </div>
              ))}
            </div>
          ))}
          {!categories?.length&&<p style={{color:"#657184"}}>No categories found.</p>}
        </div>
      </section>
    </main>
  );
}
