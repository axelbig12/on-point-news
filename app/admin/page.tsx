import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

export default async function Admin({searchParams}:{searchParams:Promise<{published?:string}>}) {
  const {published}=await searchParams;
  const {db,user}=await requireAdmin();
  const {data:articles}=await db.from("articles").select("id,headline,status,updated_at").order("updated_at",{ascending:false}).limit(100);
  return <main className="admin-shell" style={{maxWidth:980,margin:"48px auto",padding:24,fontFamily:"Arial,sans-serif",color:"#172334"}}>
    <header className="admin-header" style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,borderBottom:"3px solid #101f33",paddingBottom:18}}>
      <div><Link href="/" style={{color:"#c92332",fontWeight:900,textDecoration:"none"}}>ON POINT NEWS</Link><h1 style={{font:"bold 38px Georgia,serif",margin:"10px 0 4px"}}>Newsroom</h1><p style={{color:"#657184",margin:0}}>Signed in as {user.email}</p></div>
      <form action={signOut}><button style={{padding:"10px 14px",background:"#101f33",color:"white",border:0,borderRadius:4}}>Sign out</button></form>
    </header>
    {published&&<p style={{background:"#e9f7ee",padding:12}}>Article published successfully.</p>}
    <div className="admin-section-head" style={{display:"flex",justifyContent:"space-between",alignItems:"center",margin:"26px 0 14px"}}><h2 style={{font:"bold 26px Georgia,serif",margin:0}}>Articles</h2><Link href="/admin/new" style={{background:"#c92332",color:"white",padding:"12px 16px",textDecoration:"none",fontWeight:800,borderRadius:4}}>+ New draft</Link></div>
    <p style={{color:"#657184",lineHeight:1.6}}>All new stories are saved as drafts. Publishing requires your explicit approval and a completed source, fact-check and image-rights checklist.</p>
    <div style={{borderTop:"1px solid #dce1e7"}}>{(articles||[]).map(a=><Link className="admin-article-row" key={a.id} href={"/admin/"+a.id} style={{display:"flex",justifyContent:"space-between",gap:12,padding:"16px 4px",borderBottom:"1px solid #dce1e7",color:"#172334",textDecoration:"none"}}><strong>{a.headline}</strong><span style={{color:a.status==="published"?"#16713b":"#a65b00",fontSize:12,fontWeight:800,textTransform:"uppercase"}}>{a.status.replace("_"," ")}</span></Link>)}{!articles?.length&&<p style={{padding:20,color:"#657184"}}>No articles yet. Create your first draft when you are ready.</p>}</div>
  </main>;
}
