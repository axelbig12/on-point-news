import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "On Point News — The News. Straight to the Point.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "58px 68px",
          background: "#102D59",
          color: "#ffffff",
          fontFamily: "Arial, Helvetica, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", right: -110, top: -180, width: 560, height: 560, borderRadius: "50%", border: "3px solid rgba(255,255,255,.12)", display: "flex" }} />
        <div style={{ position: "absolute", right: 20, top: -50, width: 330, height: 330, borderRadius: "50%", border: "2px solid rgba(242,182,50,.5)", display: "flex" }} />
        <div style={{ position: "absolute", right: 155, top: 85, width: 64, height: 64, borderRadius: "50%", background: "#E52535", border: "12px solid #ffffff", display: "flex" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 18, zIndex: 1 }}>
          <div style={{ width: 58, height: 58, borderRadius: 8, background: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 36, height: 36, borderRadius: "50%", border: "7px solid #102D59", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#E52535", display: "flex" }} />
            </div>
          </div>
          <div style={{ fontSize: 29, fontWeight: 800, letterSpacing: 2, display: "flex" }}>ON POINT <span style={{ color: "#F2B632", marginLeft: 10 }}>NEWS</span></div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 850, zIndex: 1 }}>
          <div style={{ width: 90, height: 8, background: "#E52535", display: "flex" }} />
          <div style={{ fontSize: 66, lineHeight: 1.06, fontWeight: 800, letterSpacing: -2, display: "flex" }}>The News.<br />Straight to the Point.</div>
          <div style={{ fontSize: 24, color: "#DCE7F4", letterSpacing: 1, display: "flex" }}>ACCURACY OVER SPEED. CONTEXT OVER NOISE.</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid rgba(255,255,255,.25)", paddingTop: 18, zIndex: 1, fontSize: 17, color: "#DCE7F4" }}>
          <span>ON-POINT-NEWS-7LEI.VERCEL.APP</span>
          <span style={{ color: "#F2B632", fontWeight: 700 }}>INDEPENDENT REPORTING</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
