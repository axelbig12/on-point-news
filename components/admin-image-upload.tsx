"use client";

import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

type ExistingImage = { path?: string; alt?: string | null; caption?: string | null; credit?: string | null } | null;

export default function AdminImageUpload({ initialImageId = null, initialImage = null }: { initialImageId?: string | null; initialImage?: ExistingImage }) {
  const [imageId, setImageId] = useState<string | null>(initialImageId);
  const [preview, setPreview] = useState<string | null>(initialImage?.path || null);
  const [alt, setAlt] = useState(initialImage?.alt || "");
  const [caption, setCaption] = useState(initialImage?.caption || "");
  const [credit, setCredit] = useState(initialImage?.credit || "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setMessage("Image must be 4 MB or smaller.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
      );
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `articles/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("media").upload(path, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;
      const { data: publicData } = supabase.storage.from("media").getPublicUrl(path);
      const { data: media, error: mediaError } = await supabase
        .from("media")
        .insert({ path: publicData.publicUrl, alt: alt.trim(), caption: caption.trim() || null, credit: credit.trim() })
        .select("id")
        .single();
      if (mediaError) throw mediaError;
      setImageId(media.id);
      setPreview(publicData.publicUrl);
      setMessage("Image uploaded and attached to this draft.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Image upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={{ border: "1px solid #dce1e7", borderRadius: 6, padding: 16, display: "grid", gap: 12 }}>
      <input type="hidden" name="image_id" value={imageId || ""} />
      <div>
        <strong style={{ color: "#101f33" }}>Featured image</strong>
        <p style={{ margin: "5px 0 0", color: "#657184", fontSize: 13 }}>JPG, PNG, or WebP · maximum 4 MB.</p>
      </div>
      {preview && <img src={preview} alt={alt || "Featured image preview"} style={{ width: "100%", maxHeight: 280, objectFit: "cover", borderRadius: 4 }} />}
      <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
        Choose image
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => upload(event.target.files?.[0])} />
      </label>
      <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
        Image description (alt text)
        <input name="image_alt" value={alt} onChange={(event) => setAlt(event.target.value)} placeholder="Describe what the image shows" style={field} />
      </label>
      <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
        Caption
        <input name="image_caption" value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="Optional caption" style={field} />
      </label>
      <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
        Photo credit
        <input name="image_credit" value={credit} onChange={(event) => setCredit(event.target.value)} placeholder="Photographer or image source" style={field} />
      </label>
      {busy && <p role="status" style={{ margin: 0, color: "#657184" }}>Uploading image…</p>}
      {message && <p role="status" style={{ margin: 0, color: message.includes("failed") || message.includes("Please") ? "#a11" : "#16713b" }}>{message}</p>}
    </section>
  );
}

const field = { width: "100%", padding: 10, border: "1px solid #ccd3dc", borderRadius: 4 } as const;
