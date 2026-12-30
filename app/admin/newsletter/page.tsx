import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";

type Subscriber = { id: string; email: string; consented_at: string; confirmed_at: string | null; frequency: string; language: string; unsubscribed_at: string | null };

export default async function NewsletterAdminPage() {
  const { db } = await requireAdmin();
  const { data, error, count } = await db.from("newsletter_subscribers")
    .select("id,email,consented_at,confirmed_at,frequency,language,unsubscribed_at", { count: "exact" })
    .order("consented_at", { ascending: false }).limit(500);
  const subscribers = (data || []) as Subscriber[];
  const active = subscribers.filter(s => !s.unsubscribed_at);
  const fmt = (value: string) => new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  return <main style={{ maxWidth: 1080, margin: "38px auto", padding: 24, color: "#172334", fontFamily: "Arial,sans-serif" }}>
    <header style={{ borderBottom: "3px solid #101f33", paddingBottom: 18 }}>
      <Link href="/admin" style={{ color: "#c92332", fontWeight: 900, textDecoration: "none" }}>← NEWSROOM</Link>
      <h1 style={{ font: "bold 39px Georgia,serif", margin: "12px 0 5px" }}>Newsletter subscribers</h1>
      <p style={{ color: "#657184", margin: 0 }}>Consent records and subscriber preferences. Email delivery is not configured yet.</p>
    </header>
    {error && <p role="alert" style={{ background: "#fff1f1", padding: 14, color: "#9b1c28" }}>Subscriber records could not be loaded: {error.message}</p>}
    <section style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: "22px 0" }}>
      <div style={{ border: "1px solid #dce1e7", borderTop: "3px solid #c92332", padding: 18, minWidth: 170 }}><span style={{ color: "#657184", fontSize: 10, fontWeight: 900 }}>TOTAL RECORDS</span><strong style={{ display: "block", font: "bold 30px Georgia,serif", marginTop: 7 }}>{count ?? 0}</strong></div>
      <div style={{ border: "1px solid #dce1e7", borderTop: "3px solid #278052", padding: 18, minWidth: 170 }}><span style={{ color: "#657184", fontSize: 10, fontWeight: 900 }}>NOT UNSUBSCRIBED</span><strong style={{ display: "block", font: "bold 30px Georgia,serif", marginTop: 7 }}>{active.length}</strong></div>
    </section>
    <div style={{ overflowX: "auto", border: "1px solid #dce1e7" }}>
      <table style={{ width: "100%", minWidth: 760, borderCollapse: "collapse", textAlign: "left" }}>
        <thead><tr style={{ background: "#f3f5f7", color: "#657184", fontSize: 10, letterSpacing: ".08em" }}>{["EMAIL","FREQUENCY","LANGUAGE","CONSENT RECORDED","STATUS"].map(x=><th key={x} style={{ padding: 13 }}>{x}</th>)}</tr></thead>
        <tbody>{subscribers.map(s=><tr key={s.id} style={{ borderTop: "1px solid #e8ebef", fontSize: 12 }}>
          <td style={{ padding: 13, fontWeight: 800 }}>{s.email}</td><td style={{ padding: 13, textTransform: "capitalize" }}>{s.frequency}</td><td style={{ padding: 13 }}>{({en:"English",es:"Spanish",pt:"Portuguese"} as Record<string,string>)[s.language] || s.language}</td><td style={{ padding: 13 }}>{fmt(s.consented_at)}</td><td style={{ padding: 13, color: s.unsubscribed_at ? "#9b1c28" : s.confirmed_at ? "#16713b" : "#9a6200", fontWeight: 800 }}>{s.unsubscribed_at ? "Unsubscribed" : s.confirmed_at ? "Confirmed" : "Pending confirmation"}</td>
        </tr>)}
        {!subscribers.length && <tr><td colSpan={5} style={{ padding: 24, color: "#657184" }}>No newsletter subscribers yet.</td></tr>}</tbody>
      </table>
    </div>
    <p style={{ color: "#7a8491", fontSize: 11, lineHeight: 1.6, marginTop: 14 }}>Only the admin can view subscriber records. Signup currently records consent and preferences; confirmation emails, newsletter sending and unsubscribe links are not active yet.</p>
  </main>;
}
