import { ImageResponse } from "next/og";
import { publicDb } from "@/lib/supabase/public";

export const runtime = "edge";
export const alt = "On Point News article preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ArticleOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = publicDb();
  const { data: story } = await db
    .from("articles")
    .select("headline,categories(name)")
    .eq("slug", slug)
    .eq("status", "published")
    .lte("publish_at", new Date().toISOString())
    .maybeSingle();

  if (!story) return new Response("Not found", { status: 404 });

  const categoryData = story.categories as { name?: string } | { name?: string }[] | null;
  const category = Array.isArray(categoryData) ? categoryData[0]?.name : categoryData?.name;
  const headline = story.headline;
  const headlineSize = headline.length > 100 ? 43 : headline.length > 72 ? 51 : 62;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "54px 68px",
          background: "#102D59",
          color: "#ffffff",
          fontFamily: "Arial, Helvetica, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", right: -125, top: -185, width: 570, height: 570, borderRadius: "50%", border: "3px solid rgba(255,255,255,.12)", display: "flex" }} />
        <div style={{ position: "absolute", right: 18, top: -48, width: 340, height: 340, borderRadius: "50%", border: "2px solid rgba(242,182,50,.55)", display: "flex" }} />
        <div style={{ position: "absolute", right: 150, top: 82, width: 70, height: 70, borderRadius: "50%", background: "#E52535", border: "12px solid #ffffff", display: "flex" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 18, zIndex: 1 }}>
          <div style={{ width: 58, height: 58, borderRadius: 8, background: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 36, height: 36, borderRadius: "50%", border: "7px solid #102D59", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#E52535", display: "flex" }} />
            </div>
          </div>
          <div style={{ fontSize: 29, fontWeight: 800, letterSpacing: 2, display: "flex" }}>
            ON POINT <span style={{ color: "#F2B632", marginLeft: 10 }}>NEWS</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 990, zIndex: 1 }}>
          <div style={{ width: 88, height: 8, background: "#E52535", display: "flex" }} />
          {category && (
            <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 3, color: "#F2B632", display: "flex" }}>
              {category.toUpperCase()}
            </div>
          )}
          <div style={{ fontSize: headlineSize, lineHeight: 1.08, fontWeight: 800, letterSpacing: -1.5, display: "flex" }}>
            {headline}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid rgba(255,255,255,.25)", paddingTop: 18, zIndex: 1, fontSize: 17, color: "#DCE7F4" }}>
          <span>ON-POINT-NEWS-7LEI.VERCEL.APP</span>
          <span style={{ color: "#F2B632", fontWeight: 700 }}>ACCURACY OVER SPEED. CONTEXT OVER NOISE.</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
