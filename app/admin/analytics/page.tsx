import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";

type EventRow = { article_id: string; session_id: string; occurred_at: string; event_type: string; referrer: string | null; device_type: string };
const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);
const pct = (n: number) => Math.round(n * 100) + "%";

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const params = await searchParams;
  const ranges = ["7", "30", "90", "365", "all"];
  const days = ranges.includes(params.days || "") ? params.days || "30" : "30";
  const { db } = await requireAdmin();
  const now = new Date();
  const cutoff = days === "all" ? null : new Date(now.getTime() - Number(days) * 86400000).toISOString();
  const [{ data: articles, error: articleError }, { data: categories }] = await Promise.all([
    db.from("articles").select("id,headline,slug,publish_at,categories(name)").eq("status", "published").lte("publish_at", now.toISOString()).order("publish_at", { ascending: false }),
    db.from("categories").select("id,name").order("position"),
  ]);
  let events: EventRow[] = [];
  let eventError: string | null = null;
  for (let offset = 0; ; offset += 1000) {
    let query = db.from("article_analytics_events").select("article_id,session_id,occurred_at,event_type,referrer,device_type").order("occurred_at", { ascending: false }).range(offset, offset + 999);
    if (cutoff) query = query.gte("occurred_at", cutoff);
    const result = await query;
    if (result.error) { eventError = result.error.message; break; }
    events = events.concat((result.data || []) as EventRow[]);
    if (!result.data || result.data.length < 1000) break;
  }
  const live = articles || [];
  const byId = new Map(live.map((a: any) => [a.id, a]));
  const views = events.filter(e => e.event_type === "page_view" && byId.has(e.article_id));
  const unique = new Set(views.map(e => e.session_id)).size;
  const stats = new Map<string, { views: number; readers: Set<string>; engaged: Set<string>; s50: Set<string>; s90: Set<string> }>();
  const get = (id: string) => { if (!stats.has(id)) stats.set(id, { views: 0, readers: new Set(), engaged: new Set(), s50: new Set(), s90: new Set() }); return stats.get(id)!; };
  for (const e of events) {
    if (!byId.has(e.article_id)) continue;
    const s = get(e.article_id);
    if (e.event_type === "page_view") { s.views++; s.readers.add(e.session_id); }
    if (e.event_type === "engaged_10s") s.engaged.add(e.session_id);
    if (e.event_type === "scroll_50") s.s50.add(e.session_id);
    if (e.event_type === "scroll_90") s.s90.add(e.session_id);
  }
  const categoriesByViews = new Map<string, number>();
  for (const c of categories || []) categoriesByViews.set(c.name, 0);
  for (const a of live as any[]) { const name = a.categories?.name || "Uncategorized"; categoriesByViews.set(name, (categoriesByViews.get(name) || 0) + (stats.get(a.id)?.views || 0)); }
  const categoryRows = [...categoriesByViews].map(([name, count]) => ({ name, count })).sort((a,b) => b.count-a.count);
  const maxCategory = Math.max(1, ...categoryRows.map(x => x.count));
  const stories = (live as any[]).map(a => ({ ...a, stats: stats.get(a.id) || { views: 0, readers: new Set<string>(), engaged: new Set<string>(), s50: new Set<string>(), s90: new Set<string>() } })).sort((a,b) => b.stats.views-a.stats.views);
  const maxStory = Math.max(1, ...stories.map(a => a.stats.views));
  const trendLength = days === "7" ? 7 : 14;
  const trend = Array.from({ length: trendLength }, (_, i) => {
    const d = new Date(now); d.setHours(0,0,0,0); d.setDate(d.getDate() - (trendLength - 1 - i));
    const key = d.toISOString().slice(0,10);
    return { key, label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), count: views.filter(e => e.occurred_at.slice(0,10) === key).length };
  });
  const maxTrend = Math.max(1, ...trend.map(d => d.count));
  const devices = ["desktop","mobile","tablet"].map(device => ({ device, count: views.filter(e => e.device_type === device).length }));
  const sources = new Map<string, number>();
  for (const e of views) { const source = e.referrer || "Direct / unknown"; sources.set(source, (sources.get(source) || 0) + 1); }
  const referrers = [...sources].map(([name,count]) => ({ name,count })).sort((a,b) => b.count-a.count).slice(0,6);
  const avg = live.length ? views.length / live.length : 0;

  return <main className="analytics-shell" style={{ maxWidth:1180, margin:"36px auto", padding:24, color:"#172334", fontFamily:"Arial,sans-serif" }}>
    <header className="analytics-header" style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:16, borderBottom:"3px solid #101f33", paddingBottom:18 }}>
      <div><Link href="/admin" style={{ color:"#c92332", fontWeight:900, textDecoration:"none", letterSpacing:".08em" }}>← NEWSROOM</Link><h1 style={{ font:"bold 40px Georgia,serif", margin:"10px 0 4px" }}>News analytics</h1><p style={{ color:"#657184", margin:0 }}>Understand what readers are choosing, reading and sharing.</p></div>
      <nav className="analytics-range" aria-label="Analytics date range">{ranges.map(v => <Link key={v} href={v === "30" ? "/admin/analytics" : "/admin/analytics?days="+v} aria-current={days===v ? "page":undefined}>{v==="all" ? "All time" : v+" days"}</Link>)}</nav>
    </header>
    {eventError && <p role="alert" style={{ background:"#fff1f1", padding:14, color:"#9b1c28" }}>Analytics data could not be loaded: {eventError}</p>}
    {articleError && <p role="alert" style={{ background:"#fff1f1", padding:14, color:"#9b1c28" }}>Published stories could not be loaded: {articleError.message}</p>}
    <section className="analytics-kpis">{[["Article views",fmt(views.length),"Total published-story page views"],["Unique readers",fmt(unique),"Estimated unique browsers"],["Engaged visits",fmt(new Set(events.filter(e=>e.event_type==="engaged_10s").map(e=>e.article_id+":"+e.session_id)).size),"Stayed on an article for 10+ seconds"],["Average views / story",avg.toFixed(1),"Across published stories in this period"]].map(([label,value,note])=><div className="analytics-kpi" key={label}><span>{label}</span><strong>{value}</strong><small>{note}</small></div>)}</section>
    <section className="analytics-panel" style={{ marginTop:24 }}><div className="analytics-section-title"><div><span>PERFORMANCE</span><h2>Daily article views</h2></div><small>Last {trendLength} days</small></div><div className="analytics-trend" role="img" aria-label={"Daily article views: "+trend.map(d=>d.label+" "+d.count).join(", ")}>{trend.map(d=><div className="analytics-day" key={d.key}><strong>{d.count}</strong><div className="analytics-bar-track"><i style={{ height:Math.max(d.count?8:3,d.count/maxTrend*100)+"%" }}/></div><small>{d.label}</small></div>)}</div></section>
    <div className="analytics-two-col">
      <section className="analytics-panel"><div className="analytics-section-title"><div><span>WHAT READERS WANT</span><h2>Views by category</h2></div></div>{categoryRows.map(c=><div className="analytics-rank" key={c.name}><div><strong>{c.name}</strong><b>{fmt(c.count)}</b></div><div className="analytics-rank-track"><i style={{ width:c.count/maxCategory*100+"%" }}/></div></div>)}</section>
      <section className="analytics-panel"><div className="analytics-section-title"><div><span>HOW THEY ARRIVE</span><h2>Traffic sources</h2></div></div>{referrers.length?referrers.map(s=><div className="analytics-simple-row" key={s.name}><span>{s.name}</span><strong>{fmt(s.count)}</strong></div>):<p>No referral data yet. New visits will appear here.</p>}<div className="analytics-section-title" style={{ marginTop:22 }}><div><span>READING DEVICES</span><h2>Device breakdown</h2></div></div>{devices.map(d=><div className="analytics-simple-row" key={d.device}><span style={{ textTransform:"capitalize" }}>{d.device}</span><strong>{fmt(d.count)} <small>{views.length?pct(d.count/views.length):"0%"}</small></strong></div>)}</section>
    </div>
    <section className="analytics-panel" style={{ marginTop:22 }}><div className="analytics-section-title"><div><span>STORY-BY-STORY PERFORMANCE</span><h2>Published article insights</h2></div><small>{live.length} live stories</small></div><div className="analytics-table-wrap"><table className="analytics-table"><thead><tr><th>Article</th><th>Category</th><th>Views</th><th>Unique readers</th><th>10s engaged</th><th>50% scroll</th><th>90% scroll</th></tr></thead><tbody>{stories.map((a:any)=>{const s=a.stats;return <tr key={a.id}><td><Link href={"/article/"+a.slug} target="_blank" rel="noreferrer">{a.headline}</Link><small>Published {new Date(a.publish_at).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</small></td><td>{a.categories?.name||"Uncategorized"}</td><td><strong>{fmt(s.views)}</strong><div className="analytics-mini-track"><i style={{ width:s.views/maxStory*100+"%" }}/></div></td><td>{fmt(s.readers.size)}</td><td>{fmt(s.engaged.size)} <small>{s.views?pct(s.engaged.size/s.views):"0%"}</small></td><td>{fmt(s.s50.size)}</td><td>{fmt(s.s90.size)}</td></tr>})}{!stories.length&&<tr><td colSpan={7}>No published stories yet.</td></tr>}</tbody></table></div></section>
    <p style={{ color:"#7a8491", fontSize:11, lineHeight:1.6, marginTop:15 }}>Tracking starts when this feature goes live; older visits cannot be added retroactively. Unique readers are estimated by browser session ID, not verified people. Engagement and scroll metrics are recorded when readers keep the page open and scroll. Ad blockers and privacy settings may prevent some tracking.</p>
  </main>;
}
