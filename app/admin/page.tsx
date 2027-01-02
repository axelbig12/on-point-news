import Link from "next/link";
import { isPreviewReadOnly, requireAdmin } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

const statuses = [
  ["all", "All articles"], ["draft", "Drafts"], ["in_review", "In review"],
  ["approved", "Approved"], ["scheduled", "Scheduled"], ["published", "Published"],
];

export default async function Admin({ searchParams }: { searchParams: Promise<{ published?: string; deleted?: string; error?: string; status?: string }> }) {
  const params = await searchParams;
  const readOnly = isPreviewReadOnly();
  const activeStatus = statuses.some(([key]) => key === params.status) ? (params.status || "all") : "all";
  const { db, user } = await requireAdmin();

  const [total, drafts, review, approved, publishedCount, scheduled, listResult] = await Promise.all([
    db.from("articles").select("id", { count: "exact", head: true }),
    db.from("articles").select("id", { count: "exact", head: true }).eq("status", "draft"),
    db.from("articles").select("id", { count: "exact", head: true }).eq("status", "in_review"),
    db.from("articles").select("id", { count: "exact", head: true }).eq("status", "approved"),
    db.from("articles").select("id", { count: "exact", head: true }).eq("status", "published"),
    db.from("articles").select("id", { count: "exact", head: true }).eq("status", "scheduled"),
    (() => {
      let query = db.from("articles").select("id,headline,status,updated_at,is_breaking,is_featured,image_id").order("updated_at", { ascending: false }).limit(100);
      if (activeStatus !== "all") query = query.eq("status", activeStatus);
      return query;
    })(),
  ]);

  const storyIds = (listResult.data || []).map((story) => story.id);
  const { data: storyAssets } = storyIds.length
    ? await db.from("article_media").select("article_id,asset_type").in("article_id", storyIds)
    : { data: [] as { article_id: string; asset_type: string }[] };
  const assetCounts = new Map<string, { images: number; videos: number }>();
  for (const asset of storyAssets || []) {
    const count = assetCounts.get(asset.article_id) || { images: 0, videos: 0 };
    if (asset.asset_type === "image") count.images += 1;
    if (asset.asset_type === "video") count.videos += 1;
    assetCounts.set(asset.article_id, count);
  }

  const metrics = [
    { label: "Total stories", value: total.count ?? 0, note: "Across your newsroom", tone: "navy" },
    { label: "Drafts", value: drafts.count ?? 0, note: "Being prepared", tone: "slate" },
    { label: "In review", value: review.count ?? 0, note: "Waiting for attention", tone: "red" },
    { label: "Approved", value: approved.count ?? 0, note: "Ready for publishing", tone: "green" },
    { label: "Scheduled", value: scheduled.count ?? 0, note: "Set for later", tone: "blue" },
    { label: "Published", value: publishedCount.count ?? 0, note: "Live on the site", tone: "green" },
  ];

  return (
    <main className="admin-shell newsroom-dashboard" style={{ maxWidth: 1080, margin: "42px auto", padding: 24, fontFamily: "Arial,sans-serif", color: "#172334" }}>
      <header className="admin-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, borderBottom: "3px solid #101f33", paddingBottom: 18 }}>
        <div>
          <Link href="/" style={{ color: "#c92332", fontWeight: 900, textDecoration: "none", letterSpacing: ".08em" }}>ON POINT NEWS</Link>
          <h1 style={{ font: "bold 39px Georgia,serif", margin: "10px 0 4px" }}>Newsroom control center</h1>
          <p style={{ color: "#657184", margin: 0 }}>Signed in as {user.email}</p>
        </div>
        <form action={signOut}><button style={{ padding: "11px 15px", background: "#101f33", color: "white", border: 0, borderRadius: 4, fontWeight: 800 }}>Sign out</button></form>
      </header>

      {readOnly && <p role="note" style={{ marginTop: 18, padding: 12, background: "#fff7e6", color: "#805400", borderRadius: 4 }}>Preview mode — this newsroom is connected to production content for viewing only. All admin write actions are disabled.</p>}
      {params.published && <p role="status" style={{ background: "#e9f7ee", borderLeft: "4px solid #16834a", padding: 13, color: "#185b37" }}>Article published successfully.</p>}{params.deleted && <p role="status" style={{ background: "#e9f7ee", borderLeft: "4px solid #16834a", padding: 13, color: "#185b37" }}>Published article deleted.</p>}{params.error && <p role="alert" style={{ background: "#fff1f2", borderLeft: "4px solid #c92332", padding: 13, color: "#8f1d2c" }}>{params.error}</p>}

      <section style={{ marginTop: 25 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 12, flexWrap: "wrap", marginBottom: 15 }}>
          <div><span style={{ color: "#c92332", fontSize: 10, fontWeight: 900, letterSpacing: ".16em" }}>NEWSROOM SNAPSHOT</span><h2 style={{ font: "bold 27px Georgia,serif", margin: "6px 0 0" }}>Your editorial desk</h2></div>
          <div className="newsroom-actions"><Link href="/admin/categories" className="analytics-button">Manage categories</Link><Link href="/admin/media" className="analytics-button">Media library</Link><Link href="/admin/analytics" className="analytics-button">↗ News analytics</Link><Link href="/admin/newsletter" className="analytics-button">Newsletter subscribers</Link><Link href="/admin/new" style={{ display: "inline-flex", alignItems: "center", background: "#c92332", color: "white", padding: "12px 17px", textDecoration: "none", fontWeight: 900, borderRadius: 4 }}>+ Create a story</Link></div>
        </div>
        <div className="newsroom-metrics" style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 12 }}>
          {metrics.map((metric) => (
            <div key={metric.label} style={{ padding: "17px 18px", border: "1px solid #dce1e7", borderTop: "3px solid " + (metric.tone === "red" ? "#c92332" : metric.tone === "green" ? "#278052" : metric.tone === "blue" ? "#4779a8" : "#101f33"), background: "#fff" }}>
              <div style={{ color: "#657184", fontSize: 10, fontWeight: 900, letterSpacing: ".12em", textTransform: "uppercase" }}>{metric.label}</div>
              <div style={{ font: "bold 34px Georgia,serif", margin: "8px 0 4px", color: "#101f33" }}>{metric.value}</div>
              <div style={{ color: "#657184", fontSize: 11 }}>{metric.note}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="editorial-reminder" style={{ display: "flex", alignItems: "center", gap: 15, margin: "23px 0 27px", padding: 18, background: "#f3f5f7", borderLeft: "4px solid #c92332" }}>
        <div aria-hidden="true" style={{ width: 36, height: 36, flex: "0 0 36px", display: "grid", placeItems: "center", borderRadius: "50%", background: "#fff", color: "#c92332", fontSize: 18, fontWeight: 900 }}>✓</div>
        <div><strong style={{ display: "block", font: "bold 17px Georgia,serif" }}>You are the final editor.</strong><span style={{ color: "#657184", fontSize: 13, lineHeight: 1.6 }}>Approval and publication are separate. Approve a story when your checks are complete; it stays private until you explicitly choose to publish it.</span></div>
      </section>

      <section>
        <div className="admin-section-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, margin: "24px 0 14px" }}>
          <div><span style={{ color: "#c92332", fontSize: 10, fontWeight: 900, letterSpacing: ".15em" }}>EDITORIAL WORKFLOW</span><h2 style={{ font: "bold 27px Georgia,serif", margin: "5px 0 0" }}>Story desk</h2></div>
          <span style={{ color: "#657184", fontSize: 11 }}>Showing up to 100 recent stories</span>
        </div>
        <nav className="newsroom-filters" aria-label="Filter stories" style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: "0 0 15px", border: 0, justifyContent: "flex-start" }}>
          {statuses.map(([key, label]) => (
            <Link key={key} href={key === "all" ? "/admin" : "/admin?status=" + key} aria-current={activeStatus === key ? "page" : undefined} style={{ padding: "9px 12px", background: activeStatus === key ? "#101f33" : "#f3f5f7", color: activeStatus === key ? "#fff" : "#344256", textDecoration: "none", fontSize: 11, fontWeight: 800, borderRadius: 3 }}>{label}</Link>
          ))}
        </nav>
        <div style={{ borderTop: "1px solid #dce1e7" }}>
          {(listResult.data || []).map((article) => (
            <Link className="admin-article-row" key={article.id} href={"/admin/" + article.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "17px 5px", borderBottom: "1px solid #dce1e7", color: "#172334", textDecoration: "none" }}>
              <span><strong style={{ display: "block", fontSize: 14 }}>{article.headline}</strong><span style={{ display: "flex", gap: 7, flexWrap: "wrap", marginTop: 6 }}>{article.is_breaking && <small style={{ color: "#c92332", fontSize: 9, fontWeight: 900, letterSpacing: ".08em" }}>BREAKING NEWS</small>}{article.is_featured && <small style={{ color: "#344f6b", fontSize: 9, fontWeight: 900, letterSpacing: ".08em" }}>EDITOR'S PICK</small>}</span><small style={{ display: "block", color: "#8791a0", marginTop: 5 }}>Last updated {new Date(article.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</small><small style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 7, color: "#526174", fontWeight: 700 }}><span>{(article.image_id ? 1 : 0) + (assetCounts.get(article.id)?.images || 0)} image{(article.image_id ? 1 : 0) + (assetCounts.get(article.id)?.images || 0) === 1 ? "" : "s"}</span><span>{assetCounts.get(article.id)?.videos || 0} video{(assetCounts.get(article.id)?.videos || 0) === 1 ? "" : "s"}</span></small></span>
              <span style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}><span style={{ color: article.status === "published" ? "#16713b" : article.status === "in_review" ? "#c92332" : article.status === "approved" ? "#17643a" : "#a65b00", fontSize: 10, fontWeight: 900, textTransform: "uppercase", whiteSpace: "nowrap" }}>{article.status.replace("_", " ")}</span>{(article.status === "draft" || article.status === "in_review") && <span style={{ background: "#17643a", color: "#fff", padding: "8px 10px", borderRadius: 3, fontSize: 10, fontWeight: 900, whiteSpace: "nowrap" }}>Review &amp; approve</span>}</span>
            </Link>
          ))}
          {!listResult.data?.length && <p style={{ padding: 22, color: "#657184" }}>No stories in this view. Choose another filter or create a new draft.</p>}
        </div>
      </section>
    </main>
  );
}
