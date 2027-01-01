import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";
import AdminImageUpload from "@/components/admin-image-upload";
import { saveMediaDetails } from "./actions";

type MediaRow = { id: string; path: string; alt: string | null; description: string | null; caption: string | null; credit: string | null; license: string | null };

export default async function MediaLibrary({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const params = await searchParams;\n  const readOnly = process.env.VERCEL_ENV === "preview";
  const { db } = await requireAdmin();
  const [{ data: media, error: mediaError }, { data: articles, error: articleError }] = await Promise.all([
    db.from("media").select("id,path,alt,description,caption,credit,license").order("id", { ascending: false }),
    db.from("articles").select("id,headline,status,image_id").not("image_id", "is", null),
  ]);
  const linked = new Map<string, { headline: string; status: string }[]>();
  for (const article of articles || []) {
    if (!article.image_id) continue;
    const current = linked.get(article.image_id) || [];
    current.push({ headline: article.headline, status: article.status });
    linked.set(article.image_id, current);
  }

  return <main style={{ maxWidth: 1100, margin: "42px auto", padding: 24, fontFamily: "Arial,sans-serif", color: "#172334" }}>
    <Link href="/admin" style={{ color: "#c92332", fontWeight: 800, textDecoration: "none" }}>← Newsroom</Link>
    <header style={{ borderBottom: "3px solid #101f33", padding: "16px 0 20px", marginBottom: 24 }}>\n      {readOnly && <p role="note" style={{ padding: 12, background: "#fff7e6", color: "#805400", borderRadius: 4 }}>Preview mode — this page uses production content for viewing only. Uploads and edits are disabled.</p>}
      <span style={{ color: "#c92332", fontSize: 10, fontWeight: 900, letterSpacing: ".16em" }}>EDITORIAL ASSETS</span>
      <h1 style={{ font: "bold 38px Georgia,serif", margin: "8px 0" }}>Media library</h1>
      <p style={{ color: "#657184", margin: 0, lineHeight: 1.6 }}>Review uploaded photos, complete their descriptions and rights information, and see where each image is already used. This page never attaches or replaces an article image.</p>
    </header>
    {params.saved && <p role="status" style={{ padding: 12, background: "#edf7f0", color: "#17643a" }}>Image details saved.</p>}
    {params.error && <p role="alert" style={{ padding: 12, background: "#fff1f2", color: "#8f1d2c" }}>{params.error}</p>}
    {mediaError && <p role="alert" style={{ color: "#8f1d2c" }}>Could not load media: {mediaError.message}</p>}
    {articleError && <p role="alert" style={{ color: "#8f1d2c" }}>Could not load article usage: {articleError.message}</p>}

    <section style={{ border: "1px solid #dce1e7", padding: 18, borderRadius: 6, marginBottom: 28 }}>
      <h2 style={{ font: "bold 24px Georgia,serif", margin: "0 0 8px" }}>Upload a new image</h2>
      <p style={{ color: "#657184", fontSize: 13, lineHeight: 1.6 }}>Uploads are stored in Supabase and remain unattached until you separately choose an article and approve the match. JPG, PNG, or WebP, maximum 4 MB.</p>
      <form action={saveMediaDetails} style={{ display: "grid", gap: 12 }}>
        <AdminImageUpload readOnly={readOnly} />
        <button disabled={readOnly} style={{ padding: 12, background: "#101f33", color: "white", border: 0, borderRadius: 4, fontWeight: 800, opacity: readOnly ? 0.5 : 1 }}>Save image details</button>
      </form>
      <p style={{ color: "#657184", fontSize: 12, marginBottom: 0 }}>After uploading, complete alt text, credit, and license above, then save. The upload itself does not publish or alter an article.</p>
    </section>

    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
      <h2 style={{ font: "bold 27px Georgia,serif", margin: 0 }}>Uploaded images</h2>
      <span style={{ color: "#657184", fontSize: 12 }}>{(media || []).length} files in the library</span>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(290px,1fr))", gap: 16, marginTop: 16 }}>
      {(media as MediaRow[] || []).map((item) => {
        const usage = linked.get(item.id) || [];
        return <article key={item.id} style={{ border: "1px solid #dce1e7", borderRadius: 6, overflow: "hidden", background: "#fff" }}>
          <img src={item.path} alt={item.alt || "Image preview; description not yet supplied"} style={{ width: "100%", height: 190, objectFit: "cover", display: "block", background: "#f3f5f7" }} />
          <div style={{ padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 12 }}>
              <strong style={{ fontSize: 13 }}>Image record</strong>
              <span style={{ fontSize: 10, fontWeight: 800, color: usage.length ? "#17643a" : "#8a5a12" }}>{usage.length ? "IN USE" : "UNASSIGNED"}</span>
            </div>
            <form action={saveMediaDetails} style={{ display: "grid", gap: 9 }}>
              <input type="hidden" name="image_id" value={item.id} />
              <label style={label}>Description<input name="image_description" defaultValue={item.description || ""} placeholder="What the photo depicts; note if illustrative" style={field} /></label>
              <label style={label}>Alt text<input name="image_alt" defaultValue={item.alt || ""} required placeholder="Describe the visible image" style={field} /></label>
              <label style={label}>Caption<input name="image_caption" defaultValue={item.caption || ""} placeholder="Optional caption" style={field} /></label>
              <label style={label}>Photo credit<input name="image_credit" defaultValue={item.credit || ""} required placeholder="Photographer or source" style={field} /></label>
              <label style={label}>License / usage rights<input name="image_license" defaultValue={item.license || ""} required placeholder="Exact license or permission" style={field} /></label>
              <button disabled={readOnly} style={{ padding: 10, border: "1px solid #101f33", background: "#fff", color: "#101f33", borderRadius: 4, fontWeight: 800, opacity: readOnly ? 0.5 : 1 }}>Save details</button>
            </form>
            <div style={{ borderTop: "1px solid #e8ebef", marginTop: 13, paddingTop: 11 }}>
              <strong style={{ fontSize: 11, color: "#657184" }}>CURRENT ARTICLE USE</strong>
              {usage.length ? usage.map((story, i) => <p key={i} style={{ fontSize: 12, margin: "7px 0 0", lineHeight: 1.5 }}>{story.headline} <span style={{ color: "#657184" }}>({story.status})</span></p>) : <p style={{ color: "#657184", fontSize: 12, margin: "7px 0 0" }}>Not attached to an article.</p>}
            </div>
          </div>
        </article>;
      })}
    </div>
    {!media?.length && !mediaError && <p style={{ color: "#657184" }}>No images have been uploaded yet.</p>}
  </main>;
}

const field = { width: "100%", padding: 10, border: "1px solid #ccd3dc", borderRadius: 4, marginTop: 5 } as const;
const label = { display: "grid", gap: 3, fontSize: 12, fontWeight: 700, color: "#344256" } as const;
