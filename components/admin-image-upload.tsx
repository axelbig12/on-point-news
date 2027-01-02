"use client";

import { useRef, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { attachArticleImage, attachExistingArticleImage } from "@/app/admin/actions";

type ExistingImage = { path?: string; alt?: string | null; description?: string | null; caption?: string | null; credit?: string | null } | null;
type AvailableImage = { id: string; path: string; alt?: string | null; description?: string | null; caption?: string | null; credit?: string | null; created_at?: string };

async function optimizeImage(file: File): Promise<File> {
  if (typeof createImageBitmap === "undefined") return file;
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp", lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}

export default function AdminImageUpload({ initialImageId = null, initialImage = null, articleId = null, availableMedia = [], readOnly = false }: { initialImageId?: string | null; initialImage?: ExistingImage; articleId?: string | null; availableMedia?: AvailableImage[]; readOnly?: boolean }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [imageId, setImageId] = useState<string | null>(initialImageId);
  const [preview, setPreview] = useState<string | null>(initialImage?.path || null);
  const [alt, setAlt] = useState(initialImage?.alt || "");
  const [description, setDescription] = useState(initialImage?.description || "");
  const [caption, setCaption] = useState(initialImage?.caption || "");
  const [credit, setCredit] = useState(initialImage?.credit || "");
  const [license, setLicense] = useState("Not specified");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [message, setMessage] = useState("");

  async function useExisting(mediaId: string) {
    if (readOnly) { setMessage("Preview mode: image attachments are disabled."); return; }
    if (!articleId) return;
    setBusy(true);
    setMessage("");
    try {
      const media = await attachExistingArticleImage(articleId, mediaId);
      setImageId(media.id);
      setPreview(media.path);
      setAlt(media.alt || "");
      setDescription(media.description || "");
      setCaption(media.caption || "");
      setCredit(media.credit || "");
      setMessage("Existing image attached to this article.");
    } catch (error) {
      const detail = error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message) : error instanceof Error ? error.message : String(error);
      setMessage("Could not attach image: " + detail);
    } finally {
      setBusy(false);
    }
  }

  async function upload(file?: File) {
    if (readOnly) { setMessage("Preview mode: uploads are disabled."); return; }
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    setBusy(true);
    setMessage("");
    setStage("Optimizing image…");
    let stageName = "Preparing image";
    try {
      const optimized = await optimizeImage(file);
      if (optimized.size > 4_000_000) throw new Error("The optimized image is still larger than 4 MB. Choose a smaller photo.");
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
      );
      const ext = optimized.type === "image/webp" ? "webp" : optimized.type === "image/png" ? "png" : "jpg";
      const path = `articles/${crypto.randomUUID()}.${ext}`;
      stageName = "Uploading image";
      setStage(`Uploading optimized photo (${(optimized.size / 1024).toFixed(0)} KB)…`);
      const { error: uploadError } = await supabase.storage.from("media").upload(path, optimized, {
        cacheControl: "3600",
        contentType: optimized.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;
      stageName = "Saving image details";
      setStage("Saving image details…");
      const { data: publicData } = supabase.storage.from("media").getPublicUrl(path);
      const { data: media, error: mediaError } = await supabase
        .from("media")
        .insert({ path: publicData.publicUrl, alt: alt.trim(), description: description.trim() || null, caption: caption.trim() || null, credit: credit.trim(), license: license.trim() || "Not specified" })
        .select("id")
        .single();
      if (mediaError) throw mediaError;
      stageName = "Attaching image to article";
      if (articleId) {
        setStage("Attaching photo to article…");
        await attachArticleImage(articleId, media.id);
      }
      setImageId(media.id);
      setPreview(publicData.publicUrl);
      setMessage(articleId ? "Image uploaded and attached to this article." : "Image uploaded. Save the draft to attach it.");
    } catch (error) {
      const detail = error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message) : error instanceof Error ? error.message : String(error);
      setMessage(`${stageName} failed: ${detail || "Unknown error. Please try again."}`);
    } finally {
      setBusy(false);
      setStage("");
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return (
    <section style={{ border: "1px solid #dce1e7", borderRadius: 6, padding: 16, display: "grid", gap: 12 }}>
      <input type="hidden" name="image_id" value={imageId || ""} />
      {readOnly && <p role="note" style={{margin:0,padding:10,background:"#fff7e6",color:"#805400",borderRadius:4,fontSize:12}}>Preview mode — image uploads and attachments are disabled.</p> }
      {articleId && availableMedia.length > 0 && (
        <div style={{ display: "grid", gap: 10 }}>
          <strong style={{ color: "#101f33" }}>Suggested images for this story</strong>
          <p style={{ margin: 0, color: "#657184", fontSize: 13 }}>Only a few existing photos with descriptions matching this article are shown here. The full media library stays separate.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10 }}>
            {availableMedia.map((media) => (
              <div key={media.id} style={{ border: "1px solid #dce1e7", borderRadius: 5, padding: 8, display: "grid", gap: 7 }}>
                <img src={media.path} alt={media.alt || "Previously uploaded image"} style={{ width: "100%", height: 105, objectFit: "cover", borderRadius: 3 }} />
                <span style={{ color: "#657184", fontSize: 11 }}>{media.created_at ? new Date(media.created_at).toLocaleString() : "Earlier upload"}</span>
                <button type="button" disabled={busy || readOnly} onClick={() => useExisting(media.id)} style={{ padding: "8px 9px", background: "#e9edf2", color: "#101f33", border: 0, borderRadius: 4, fontWeight: 700, cursor: busy ? "wait" : "pointer" }}>Use this image</button>
              </div>
            ))}
          </div>
        </div>
      )}
      <div>
        <strong style={{ color: "#101f33" }}>Featured image</strong>
        <p style={{ margin: "5px 0 0", color: "#657184", fontSize: 13 }}>JPG, PNG, or WebP · maximum 4 MB after optimization. Photos are resized to a maximum 1800 px before upload when that reduces file size.</p>
      </div>
      {preview && <img src={preview} alt={alt || "Featured image preview"} style={{ width: "100%", maxHeight: 280, objectFit: "cover", borderRadius: 4 }} />}
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || readOnly} onChange={(event) => upload(event.target.files?.[0])} style={{ display: "none" }} aria-label="Choose a featured image" />
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", padding: 14, background: "#f7f8fa", border: "1px dashed #b9c3cf", borderRadius: 6 }}>
        <button type="button" disabled={busy || readOnly} onClick={() => fileInput.current?.click()} style={{ display: "inline-flex", alignItems: "center", gap: 9, padding: "11px 16px", background: "#101f33", color: "#fff", border: 0, borderRadius: 5, fontSize: 13, fontWeight: 800, cursor: busy ? "wait" : "pointer", opacity: busy ? 0.65 : 1 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5M12 3v12" /></svg>
          {preview ? "Replace image" : "Choose a photo"}
        </button>
        <span style={{ color: "#657184", fontSize: 12 }}>Select a JPG, PNG, or WebP file from your computer.</span>
      </div>
      <label style={label}>Image description<input name="image_description" disabled={readOnly} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Explain what the photo depicts and whether it is illustrative" style={field} /></label>
      <label style={label}>Image alt text<input name="image_alt" disabled={readOnly} value={alt} onChange={(event) => setAlt(event.target.value)} placeholder="Describe the visible image for screen readers" style={field} /></label>
      <label style={label}>Caption<input name="image_caption" disabled={readOnly} value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="Optional caption" style={field} /></label>
      <label style={label}>Photo credit<input name="image_credit" disabled={readOnly} value={credit} onChange={(event) => setCredit(event.target.value)} placeholder="Photographer or image source" style={field} /></label>
      <label style={label}>Image license / usage rights<input name="image_license" disabled={readOnly} value={license} onChange={(event) => setLicense(event.target.value)} placeholder="Exact license or permission" style={field} /></label>
      {busy && <p role="status" aria-live="polite" style={{ margin: 0, color: "#657184" }}>{stage || "Working…"}</p>}
      {message && <p role="status" style={{ margin: 0, color: message.includes("failed") || message.includes("Please") ? "#a11" : "#16713b" }}>{message}</p>}
    </section>
  );
}

const field = { width: "100%", padding: 10, border: "1px solid #ccd3dc", borderRadius: 4 } as const;
const label = { display: "grid", gap: 6, fontSize: 14 } as const;
