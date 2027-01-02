"use client";

import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { addArticleMedia, moveArticleMedia, removeArticleMedia } from "@/app/admin/actions";

type SuggestedImage = { id: string; path: string; alt?: string | null; caption?: string | null; description?: string | null; credit?: string | null };
type Asset = {
  id: string;
  asset_type: "image" | "video";
  placement: "inline" | "gallery" | "video";
  sort_order: number;
  paragraph_index: number;
  external_url?: string | null;
  caption?: string | null;
  media?: SuggestedImage | SuggestedImage[] | null;
};

export default function ArticleMediaManager({ articleId, assets, suggestions = [], readOnly = false }: {
  articleId: string;
  assets: Asset[];
  suggestions?: SuggestedImage[];
  readOnly?: boolean;
}) {
  const [placement, setPlacement] = useState<"inline" | "gallery">("inline");
  const [paragraphIndex, setParagraphIndex] = useState(2);
  const [caption, setCaption] = useState("");
  const [alt, setAlt] = useState("");
  const [credit, setCredit] = useState("");
  const [license, setLicense] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function uploadSupportingImage(file?: File) {
    if (readOnly) { setMessage("Preview mode: uploads are disabled."); return; }
    if (!file) return;
    if (!alt.trim() || !credit.trim() || !license.trim()) { setMessage("Add alt text, photo credit, and exact usage rights before uploading."); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Choose a JPG, PNG, or WebP photo."); return;
    }
    setBusy(true); setMessage("Optimizing and uploading supporting image…");
    let mediaId = "";
    try {
      let optimized = file;
      if (typeof createImageBitmap !== "undefined") {
        const bitmap = await createImageBitmap(file);
        try {
          const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.82));
            if (blob && blob.size < optimized.size) optimized = new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
          }
        } finally { bitmap.close(); }
      }
      if (optimized.size > 4_000_000) throw new Error("The optimized photo is still larger than 4 MB.");
      const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
      const ext = optimized.type === "image/webp" ? "webp" : optimized.type === "image/png" ? "png" : "jpg";
      const path = `articles/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("media").upload(path, optimized, { cacheControl: "3600", contentType: optimized.type, upsert: false });
      if (uploadError) throw uploadError;
      const { data: publicData } = supabase.storage.from("media").getPublicUrl(path);
      const { data, error } = await supabase.from("media").insert({
        path: publicData.publicUrl, alt: alt.trim(), description: "Supporting image for this article",
        caption: caption.trim() || null, credit: credit.trim(), license: license.trim() || "Not specified"
      }).select("id").single();
      if (error) throw error;
      mediaId = data.id;
      setMessage("Photo uploaded. Attaching it to this article…");
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setMessage("Upload failed: " + detail);
      setBusy(false);
      return;
    }
    const form = new FormData();
    form.set("article_id", articleId);
    form.set("asset_type", "image");
    form.set("placement", placement);
    form.set("media_id", mediaId);
    form.set("paragraph_index", String(paragraphIndex));
    form.set("caption", caption);
    await addArticleMedia(form);
  }

  const sorted = [...assets].sort((a,b) => a.placement.localeCompare(b.placement) || a.sort_order-b.sort_order);
  return <section style={{ border: "1px solid #dce1e7", borderRadius: 6, padding: 16, display: "grid", gap: 14 }}>
    <div>
      <h2 style={{ margin: 0, font: "bold 23px Georgia,serif", color: "#101f33" }}>Article media studio</h2>
      <p style={{ margin: "6px 0 0", color: "#657184", fontSize: 13, lineHeight: 1.6 }}>Add supporting photos that belong to this story, choose where they appear, and reorder them. The featured image above remains separate.</p>
      {readOnly && <p role="note" style={{ padding: 10, background: "#fff7e6", color: "#805400", borderRadius: 4 }}>Preview mode — media changes are disabled.</p>}
    </div>

    <form action={addArticleMedia} style={{ display: "grid", gap: 10, padding: 13, background: "#f7f8fa", borderRadius: 5 }}>
      <strong>Add a photo already suggested for this story</strong>
      <input type="hidden" name="article_id" value={articleId}/>
      <input type="hidden" name="asset_type" value="image"/>
      <label style={label}>Suggested photo
        <select name="media_id" required disabled={readOnly || !suggestions.length} style={field}>
          <option value="">Choose a suggested image</option>
          {suggestions.map(item => <option key={item.id} value={item.id}>{item.alt || item.caption || item.description || "Article image"}</option>)}
        </select>
      </label>
      <label style={label}>Placement
        <select name="placement" value={placement} onChange={e=>setPlacement(e.target.value as "inline"|"gallery")} disabled={readOnly} style={field}>
          <option value="inline">Inline in the article</option><option value="gallery">Photo carousel / gallery</option>
        </select>
      </label>
      {placement === "inline" && <label style={label}>Insert after paragraph
        <input name="paragraph_index" type="number" min="1" max="100" value={paragraphIndex} onChange={e=>setParagraphIndex(Math.max(1,Number(e.target.value)||1))} disabled={readOnly} style={field}/>
      </label>}
      <label style={label}>Caption (optional)<input name="caption" value={caption} onChange={e=>setCaption(e.target.value)} disabled={readOnly} style={field}/></label>
      <button disabled={readOnly || !suggestions.length} style={button}>Add selected photo</button>
      {!suggestions.length && <small style={{color:"#657184"}}>No matching unassigned photos were found. Upload a supporting photo below or use the media library to add a properly credited asset first.</small>}
    </form>

    <div style={{ display: "grid", gap: 9, padding: 13, border: "1px solid #e4e8ed", borderRadius: 5 }}>
      <strong>Upload a supporting photo for this article</strong>
      <label style={label}>Alt text<input value={alt} onChange={e=>setAlt(e.target.value)} disabled={readOnly} required style={field} placeholder="Describe what is visible"/></label>
      <label style={label}>Caption<input value={caption} onChange={e=>setCaption(e.target.value)} disabled={readOnly} style={field} placeholder="Optional caption"/></label>
      <label style={label}>Photo credit<input value={credit} onChange={e=>setCredit(e.target.value)} disabled={readOnly} style={field} placeholder="Photographer or source"/></label>
      <label style={label}>License / usage rights<input value={license} onChange={e=>setLicense(e.target.value)} disabled={readOnly} style={field} placeholder="Exact license or permission"/></label>
      <label style={label}>Placement
        <select value={placement} onChange={e=>setPlacement(e.target.value as "inline"|"gallery")} disabled={readOnly} style={field}><option value="inline">Inline in article</option><option value="gallery">Photo carousel / gallery</option></select>
      </label>
      {placement === "inline" && <label style={label}>Insert after paragraph<input type="number" min="1" max="100" value={paragraphIndex} onChange={e=>setParagraphIndex(Math.max(1,Number(e.target.value)||1))} disabled={readOnly} style={field}/></label>}
      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={readOnly || busy} onChange={e=>uploadSupportingImage(e.target.files?.[0])}/>
      <small style={{color:"#657184"}}>JPG, PNG or WebP · max 4 MB after optimization. Upload is attached only to this article.</small>
      {message && <p role="status" style={{margin:0,color:"#526174",fontSize:12}}>{message}</p>}
    </div>

    <form action={addArticleMedia} style={{ display: "grid", gap: 10, padding: 13, background: "#f7f8fa", borderRadius: 5 }}>
      <strong>Add a video</strong>
      <input type="hidden" name="article_id" value={articleId}/>
      <input type="hidden" name="asset_type" value="video"/>
      <input type="hidden" name="placement" value="video"/>
      <label style={label}>YouTube or Vimeo URL<input name="external_url" type="url" required disabled={readOnly} placeholder="https://www.youtube.com/watch?v=…" style={field}/></label>
      <label style={label}>Video caption (optional)<input name="caption" disabled={readOnly} style={field}/></label>
      <button disabled={readOnly} style={button}>Attach video link</button>
      <small style={{color:"#657184"}}>Videos are embedded from YouTube or Vimeo; we do not upload video files or consume extra Supabase storage.</small>
    </form>

    <div style={{display:"grid",gap:9}}>
      <strong>Attached to this article ({assets.length})</strong>
      {!assets.length && <p style={{margin:0,color:"#657184",fontSize:13}}>No supporting photos or videos attached yet.</p>}
      {sorted.map((asset)=>{
        const media=Array.isArray(asset.media)?asset.media[0]:asset.media;
        const group=sorted.filter(x=>x.placement===asset.placement);
        const groupIndex=group.findIndex(x=>x.id===asset.id);
        return <div key={asset.id} style={{display:"flex",alignItems:"center",gap:10,padding:10,border:"1px solid #e4e8ed",borderRadius:5}}>
          {media?.path ? <img src={media.path} alt={media.alt||"Article supporting image"} style={{width:76,height:56,objectFit:"cover",borderRadius:3}}/> : <span style={{width:76,height:56,display:"grid",placeItems:"center",background:"#edf0f3",fontSize:11,fontWeight:800}}>VIDEO</span>}
          <div style={{flex:1,minWidth:0}}><strong style={{fontSize:12}}>{asset.asset_type==="video"?"Video link":asset.placement==="gallery"?"Gallery image":"Inline image"}</strong><small style={{display:"block",color:"#657184",marginTop:4}}>{asset.placement==="inline"?"After paragraph "+asset.paragraph_index:asset.placement==="gallery"?"Shown in photo carousel":"Embedded video"}{asset.caption?" · "+asset.caption:""}</small></div>
          <div style={{display:"flex",gap:5}}>
            <form action={moveArticleMedia}><input type="hidden" name="asset_id" value={asset.id}/><input type="hidden" name="direction" value="up"/><button disabled={readOnly||groupIndex===0} aria-label="Move media up" style={smallButton}>↑</button></form>
            <form action={moveArticleMedia}><input type="hidden" name="asset_id" value={asset.id}/><input type="hidden" name="direction" value="down"/><button disabled={readOnly||groupIndex===group.length-1} aria-label="Move media down" style={smallButton}>↓</button></form>
            <form action={removeArticleMedia}><input type="hidden" name="asset_id" value={asset.id}/><button disabled={readOnly} aria-label="Remove media" style={{...smallButton,color:"#a11"}}>×</button></form>
          </div>
        </div>;
      })}
    </div>
  </section>;
}

const field={display:"block",width:"100%",padding:10,border:"1px solid #ccd3dc",borderRadius:4,marginTop:5} as const;
const label={display:"grid",gap:3,fontSize:12,fontWeight:700,color:"#344256"} as const;
const button={padding:12,background:"#101f33",color:"#fff",border:0,borderRadius:4,fontWeight:800} as const;
const smallButton={width:30,height:30,border:"1px solid #ccd3dc",background:"#fff",borderRadius:4,fontWeight:900} as const;
