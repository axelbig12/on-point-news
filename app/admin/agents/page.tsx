import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";

const roles = [
  { name: "Research agent", stage: "Discovery", detail: "Collects recent stories from direct publisher RSS feeds and fetches source-page evidence." },
  { name: "Fact-check agent", stage: "Verification", detail: "Independently audits material claims against at least two publisher domains. Unsupported or conflicting drafts are rejected." },
  { name: "Editorial writer", stage: "Drafting", detail: "Creates one concise, neutral article using only the supplied source evidence." },
  { name: "SEO assistant", stage: "Optimization", detail: "Prepares a search title and description for the editor to review." },
];

function statusStyle(status: string) {
  if (status === "completed") return { color: "#17643b", background: "#e9f7ee" };
  if (status === "running") return { color: "#245c91", background: "#edf5ff" };
  if (status === "failed") return { color: "#9b2530", background: "#fff0f1" };
  return { color: "#805400", background: "#fff7e6" };
}

export default async function AgentsPage() {
  const { db } = await requireAdmin();
  const { data: runs, error } = await db
    .from("newsroom_runs")
    .select("id,workflow_run_id,workflow_url,status,started_at,completed_at,sources_found,drafts_saved,summary,error_message")
    .order("started_at", { ascending: false })
    .limit(12);

  return (
    <main className="admin-shell" style={{ maxWidth: 1080, margin: "42px auto", padding: 24, fontFamily: "Arial,sans-serif", color: "#172334" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", borderBottom: "3px solid #101f33", paddingBottom: 18 }}>
        <div>
          <Link href="/admin" style={{ color: "#c92332", fontWeight: 900, textDecoration: "none" }}>← NEWSROOM CONTROL CENTER</Link>
          <h1 style={{ font: "bold 38px Georgia,serif", margin: "14px 0 5px" }}>AI newsroom</h1>
          <p style={{ color: "#657184", margin: 0 }}>Automated research, verification and private draft preparation.</p>
        </div>
        <a href="https://github.com/axelbig12/on-point-news/actions/workflows/news-research.yml" target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", background: "#101f33", color: "#fff", padding: "12px 16px", borderRadius: 4, textDecoration: "none", fontWeight: 800 }}>Run / view workflow ↗</a>
      </header>

      <section style={{ marginTop: 24, padding: 18, background: "#f3f5f7", borderLeft: "4px solid #c92332" }}>
        <strong style={{ display: "block", font: "bold 18px Georgia,serif" }}>Editorial control stays with you.</strong>
        <p style={{ color: "#657184", lineHeight: 1.6, margin: "7px 0 0" }}>The automation runs every 12 hours. It can save private drafts only. It cannot approve, schedule or publish stories.</p>
      </section>

      <section style={{ marginTop: 28 }}>
        <h2 style={{ font: "bold 25px Georgia,serif", margin: "0 0 14px" }}>Newsroom agents</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
          {roles.map((role) => (
            <article key={role.name} style={{ border: "1px solid #dce1e7", padding: 17, background: "#fff" }}>
              <span style={{ color: "#c92332", fontSize: 10, fontWeight: 900, letterSpacing: ".14em", textTransform: "uppercase" }}>{role.stage}</span>
              <h3 style={{ font: "bold 19px Georgia,serif", margin: "8px 0" }}>{role.name}</h3>
              <p style={{ color: "#657184", fontSize: 13, lineHeight: 1.6, margin: 0 }}>{role.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section style={{ marginTop: 30 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
          <div><span style={{ color: "#c92332", fontSize: 10, fontWeight: 900, letterSpacing: ".15em" }}>AUTOMATION HISTORY</span><h2 style={{ font: "bold 25px Georgia,serif", margin: "5px 0 0" }}>Recent research runs</h2></div>
          <span style={{ color: "#657184", fontSize: 12 }}>Latest 12 runs</span>
        </div>
        {error && <p role="alert" style={{ padding: 13, background: "#fff0f1", color: "#9b2530" }}>Could not load run history: {error.message}</p>}
        {!error && !runs?.length && <p style={{ padding: 18, border: "1px solid #dce1e7", color: "#657184" }}>No run history yet. The next scheduled run will appear here.</p>}
        <div style={{ borderTop: "1px solid #dce1e7" }}>
          {(runs || []).map((run) => (
            <article key={run.id} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 12, alignItems: "center", padding: "15px 4px", borderBottom: "1px solid #dce1e7" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 14 }}>{new Date(run.started_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</strong>
                  <span style={{ ...statusStyle(run.status), padding: "4px 8px", borderRadius: 3, fontSize: 10, fontWeight: 900, textTransform: "uppercase" }}>{run.status}</span>
                </div>
                <p style={{ color: "#657184", fontSize: 12, margin: "6px 0 0" }}>{run.summary || "Research run recorded."}</p>
                {run.error_message && <p style={{ color: "#9b2530", fontSize: 12, margin: "6px 0 0" }}>{run.error_message}</p>}
                {run.workflow_url && <a href={run.workflow_url} target="_blank" rel="noreferrer" style={{ display: "inline-block", color: "#245c91", fontSize: 12, marginTop: 7 }}>View GitHub logs ↗</a>}
              </div>
              <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                <strong style={{ display: "block", font: "bold 22px Georgia,serif" }}>{run.drafts_saved}</strong>
                <span style={{ color: "#657184", fontSize: 10, textTransform: "uppercase" }}>Drafts saved</span>
                <span style={{ display: "block", color: "#657184", fontSize: 11, marginTop: 5 }}>{run.sources_found} sources</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
