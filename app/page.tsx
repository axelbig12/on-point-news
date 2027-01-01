import Link from "next/link";
import Image from "next/image";
import { publicDb } from "@/lib/supabase/public";
import NewsletterSignup from "@/components/newsletter-signup";

export const revalidate = 60;

const defaultCategories = [
  ["World", "world"], ["U.S.", "us"], ["Politics", "politics"],
  ["Business", "business"], ["Technology", "technology"], ["Health", "health"],
  ["Sports", "sports"], ["Entertainment", "entertainment"], ["Lifestyle", "lifestyle"],
  ["Education", "education"], ["Opinion", "opinion"],
];

function storyDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric",
  });
}

export default async function Home() {
  const db = publicDb();
  const now = new Date().toISOString();
  const [{ data: stories }, { data: categoryRows }, { data: breakingStories }, { data: featuredStories }] = await Promise.all([
    db.from("articles")
      .select("id,headline,subtitle,slug,publish_at,categories(name,slug),authors(name),media(path,alt,credit),is_breaking,is_featured")
      .eq("status", "published")
      .lte("publish_at", now)
      .order("publish_at", { ascending: false })
      .limit(10),
    db.from("categories").select("name,slug,parent_id").order("position"),
    db.from("articles")
      .select("id,headline,slug,publish_at,categories(name,slug)")
      .eq("status", "published")
      .eq("is_breaking", true)
      .lte("publish_at", now)
      .order("publish_at", { ascending: false })
      .limit(3),
    db.from("articles")
      .select("id,headline,subtitle,slug,publish_at,categories(name,slug),media(path,alt,credit)")
      .eq("status", "published")
      .eq("is_featured", true)
      .lte("publish_at", now)
      .order("publish_at", { ascending: false })
      .limit(3),
  ]);
  const categories = categoryRows?.length
    ? categoryRows.filter((category) => !category.parent_id).map((category) => [category.name, category.slug] as [string, string])
    : defaultCategories;

  const lead = stories?.[0];
  const moreStories = stories?.slice(1) ?? [];

  return (
    <main className="site-shell home-shell" style={{ maxWidth: 1220, margin: "auto", padding: "0 24px", fontFamily: "Arial,Helvetica,sans-serif", color: "#172334" }}>
      <div className="site-topline" style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "12px 0", borderBottom: "1px solid #dce1e7", fontSize: 10, fontWeight: 800, letterSpacing: ".14em", color: "#657184" }}>
        <span>INDEPENDENT NEWS · CLEAR REPORTING</span>
        <span>THE NEWS. STRAIGHT TO THE POINT.</span>
      </div>

      <header className="site-masthead" style={{ textAlign: "center", padding: "27px 0 23px" }}>
        <Link href="/" className="brand-lockup" aria-label="On Point News home" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 12, font: "900 48px Georgia,serif", letterSpacing: "-.06em", color: "#101f33", textDecoration: "none" }}>
          <Image src="/icon.svg" alt="" width={48} height={48} priority />
          <span>ON POINT <b style={{ color: "#c92332" }}>NEWS</b></span>
        </Link>
        <p style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".2em", color: "#657184", margin: "7px 0 0" }}>THE NEWS. STRAIGHT TO THE POINT.</p>
      </header>

      <nav className="category-nav" aria-label="News categories" style={{ display: "flex", justifyContent: "center", gap: 21, flexWrap: "wrap", padding: "15px 0", borderTop: "3px solid #101f33", borderBottom: "1px solid #dce1e7" }}>
        {categories.map(([name, slug]) => (
          <div key={slug} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Link href={"/category/" + slug} style={{ fontSize: 11, fontWeight: 800, color: "#101f33", textDecoration: "none" }}>{name.toUpperCase()}</Link>
            {slug === "lifestyle" && <Link href="/category/food" style={{ fontSize: 10, fontWeight: 900, color: "#c92332", textDecoration: "none", borderLeft: "1px solid #dce1e7", paddingLeft: 8 }}>FOOD ↗</Link>}
          </div>
        ))}
      </nav>

      <section className="home-intro" style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 24, padding: "35px 0 27px", borderBottom: "1px solid #dce1e7" }}>
        <div>
          <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: ".17em", color: "#c92332" }}>THE DAILY BRIEFING</span>
          <h1 style={{ font: "bold clamp(38px,5vw,60px)/1.02 Georgia,serif", letterSpacing: "-.045em", margin: "10px 0 12px", maxWidth: 760 }}>The world moves fast. Get the point.</h1>
          <p style={{ maxWidth: 620, color: "#657184", lineHeight: 1.75, margin: 0 }}>Clear reporting. Useful context. The stories that matter, without the noise.</p>
        </div>
        <div className="home-date" style={{ background: "#101f33", color: "white", padding: "15px 19px", minWidth: 168 }}>
          <span style={{ display: "block", fontSize: 9, fontWeight: 800, letterSpacing: ".15em", color: "#cbd4df" }}>YOUR NEWS DESK</span>
          <strong style={{ display: "block", font: "bold 19px Georgia,serif", marginTop: 7 }}>On Point. Always.</strong>
        </div>
      </section>

      {!!breakingStories?.length && (
        <section className="breaking-news" aria-label="Breaking news">
          <div className="breaking-label"><span aria-hidden="true" className="breaking-pulse" /> BREAKING NEWS</div>
          <div className="breaking-headlines">
            {breakingStories.map((story: any) => (
              <Link key={story.id} href={"/article/" + story.slug}>
                <span>{(story.categories as any)?.name || "NEWS"}</span>
                {story.headline}
                <b aria-hidden="true">→</b>
              </Link>
            ))}
          </div>
        </section>
      )}

      {lead ? (
        <section className="lead-story" aria-label="Latest lead story" style={{ display: "grid", gridTemplateColumns: "1.35fr 1fr", gap: 34, padding: "30px 0 36px", borderBottom: "1px solid #dce1e7" }}>
          <Link href={"/article/" + lead.slug} className="lead-visual" style={{ position: "relative", display: "block", minHeight: 350, overflow: "hidden", background: "#14263c", color: "white", textDecoration: "none" }}>
            {(lead.media as any)?.path ? (
              <Image src={(lead.media as any).path} alt={(lead.media as any).alt || lead.headline} fill priority sizes="(max-width: 768px) 100vw, 60vw" style={{ objectFit: "cover" }} />
            ) : (
              <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 78% 25%,#536d86 0,transparent 32%),linear-gradient(135deg,#101f33,#344b63)" }} />
            )}
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,transparent 35%,rgba(5,16,29,.84) 100%)" }} />
            <div style={{ position: "absolute", left: 22, bottom: 22, right: 22 }}>
              <span style={{ display: "inline-block", background: "#c92332", padding: "7px 10px", fontSize: 9, fontWeight: 900, letterSpacing: ".15em" }}>LATEST REPORT</span>
              <span style={{ display: "block", marginTop: 11, fontSize: 10, fontWeight: 800, letterSpacing: ".14em", color: "#e8edf2" }}>{(lead.categories as any)?.name || "NEWS"}</span>
            </div>
            {(lead.media as any)?.credit && <span style={{ position: "absolute", right: 22, bottom: 7, color: "#fff", fontSize: 10, textShadow: "0 1px 3px #000" }}>Photo: {(lead.media as any).credit}</span>}
          </Link>
          <div className="lead-copy" style={{ alignSelf: "center", padding: "8px 0" }}>
            <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: ".16em", color: "#c92332" }}>THE LEAD STORY</span>
            <h2 style={{ font: "bold clamp(30px,3.3vw,43px)/1.08 Georgia,serif", letterSpacing: "-.035em", margin: "13px 0" }}>
              <Link href={"/article/" + lead.slug} style={{ color: "#172334", textDecoration: "none" }}>{lead.headline}</Link>
            </h2>
            {lead.subtitle && <p style={{ color: "#657184", lineHeight: 1.8, fontSize: 15 }}>{lead.subtitle}</p>}
            <p style={{ fontSize: 11, color: "#657184", marginTop: 20 }}>{(lead.authors as any)?.name || "On Point News"} · {storyDate(lead.publish_at)}</p>
            <Link href={"/article/" + lead.slug} style={{ display: "inline-flex", alignItems: "center", gap: 10, marginTop: 8, background: "#101f33", color: "white", textDecoration: "none", padding: "13px 17px", fontSize: 10, fontWeight: 900, letterSpacing: ".12em" }}>
              READ THE STORY <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      ) : (
        <section style={{ padding: "35px 0", borderBottom: "1px solid #dce1e7" }}>
          <div style={{ padding: "30px", background: "#f3f5f7", borderLeft: "4px solid #c92332" }}>
            <span style={{ color: "#c92332", fontSize: 10, fontWeight: 900, letterSpacing: ".15em" }}>FROM OUR NEWSROOM</span>
            <h2 style={{ font: "bold 30px Georgia,serif", margin: "10px 0" }}>A sharper view of the stories that matter.</h2>
            <p style={{ color: "#657184", lineHeight: 1.7, margin: 0 }}>Our newsroom is preparing its next reports. Every article is reviewed and approved before it appears here.</p>
          </div>
        </section>
      )}

      <section className="latest-section" style={{ padding: "30px 0 35px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, borderTop: "3px solid #101f33", padding: "14px 0" }}>
          <div>
            <span style={{ color: "#c92332", fontSize: 9, fontWeight: 900, letterSpacing: ".16em" }}>STAY INFORMED</span>
            <h2 style={{ font: "bold 29px Georgia,serif", margin: "5px 0 0" }}>More headlines</h2>
          </div>
          <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: ".13em", color: "#657184" }}>PUBLISHED & EDITOR APPROVED</span>
        </div>
        {moreStories.length ? (
          <div className="headline-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", borderTop: "1px solid #dce1e7", borderLeft: "1px solid #dce1e7" }}>
            {moreStories.map((story: any) => (
              <article key={story.id} style={{ padding: 20, borderRight: "1px solid #dce1e7", borderBottom: "1px solid #dce1e7" }}>
                {(story.media as any)?.path && <Image src={(story.media as any).path} alt={(story.media as any).alt || story.headline} width={640} height={360} sizes="(max-width: 768px) 100vw, 33vw" style={{ width: "100%", height: "auto", aspectRatio: "16/9", objectFit: "cover", marginBottom: 8 }} />}
                {(story.media as any)?.credit && <p style={{ color: "#7a8491", fontSize: 10, margin: "0 0 10px" }}>Photo: {(story.media as any).credit}</p>}
                <span style={{ color: "#c92332", fontSize: 9, fontWeight: 900, letterSpacing: ".14em" }}>{(story.categories as any)?.name || "NEWS"}</span>
                <h3 style={{ font: "bold 21px/1.2 Georgia,serif", margin: "10px 0" }}><Link href={"/article/" + story.slug} style={{ color: "#172334", textDecoration: "none" }}>{story.headline}</Link></h3>
                {story.subtitle && <p style={{ color: "#657184", fontSize: 13, lineHeight: 1.65 }}>{story.subtitle}</p>}
                <p style={{ color: "#657184", fontSize: 10 }}>{(story.authors as any)?.name || "On Point News"} · {storyDate(story.publish_at)}</p>
                <Link href={"/article/" + story.slug} style={{ color: "#c92332", fontSize: 10, fontWeight: 900, letterSpacing: ".1em", textDecoration: "none" }}>READ MORE →</Link>
              </article>
            ))}
          </div>
        ) : (
          <p style={{ color: "#657184", fontSize: 13, lineHeight: 1.7, padding: "15px 0" }}>{lead ? "More reporting is on the way. Explore a topic below in the meantime." : "No stories have been published yet. Explore a topic below while our newsroom prepares its first reports."}</p>
        )}
      </section>

      {!!featuredStories?.length && (
        <section className="featured-section" aria-label="Editor's picks">
          <div className="featured-heading">
            <div><span>SELECTED BY OUR EDITORS</span><h2>Editor's picks</h2></div>
            <span className="featured-note">REPORTING WORTH YOUR TIME</span>
          </div>
          <div className="featured-grid">
            {featuredStories.map((story: any) => (
              <article key={story.id}>
                {(story.media as any)?.path && <Image src={(story.media as any).path} alt={(story.media as any).alt || story.headline} width={640} height={360} sizes="(max-width: 760px) 100vw, 33vw" style={{ width: "100%", height: "auto", aspectRatio: "16/9", objectFit: "cover", marginBottom: 12 }} />}
                {(story.media as any)?.credit && <p style={{ color: "#7a8491", fontSize: 10, margin: "0 0 10px" }}>Photo: {(story.media as any).credit}</p>}
                <span>{(story.categories as any)?.name || "NEWS"}</span>
                <h3><Link href={"/article/" + story.slug}>{story.headline}</Link></h3>
                {story.subtitle && <p>{story.subtitle}</p>}
                <Link className="featured-read" href={"/article/" + story.slug}>READ THE STORY →</Link>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="coverage-section" style={{ padding: "30px 0 38px", borderTop: "1px solid #dce1e7" }}>
        <span style={{ color: "#c92332", fontSize: 10, fontWeight: 900, letterSpacing: ".16em" }}>FOLLOW THE STORY</span>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 18, margin: "8px 0 20px" }}>
          <h2 style={{ font: "bold clamp(27px,3vw,36px) Georgia,serif", margin: 0 }}>Explore every angle.</h2>
          <span style={{ color: "#657184", fontSize: 11 }}>Choose your coverage.</span>
        </div>
        <div className="topic-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 9 }}>
          {categories.map(([name, slug], index) => (
            <Link key={slug} href={"/category/" + slug} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "15px 14px", background: index === 0 ? "#101f33" : "#f3f5f7", color: index === 0 ? "white" : "#172334", textDecoration: "none", fontSize: 11, fontWeight: 900, letterSpacing: ".06em" }}>
              {name.toUpperCase()} <span aria-hidden="true" style={{ color: index === 0 ? "#f28a93" : "#c92332" }}>↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="editorial-promise" style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 28, padding: "30px 0", borderTop: "1px solid #dce1e7" }}>
        <div>
          <span style={{ color: "#c92332", fontSize: 10, fontWeight: 900, letterSpacing: ".16em" }}>OUR STANDARD</span>
          <h2 style={{ font: "bold 31px/1.1 Georgia,serif", margin: "10px 0" }}>Accuracy over speed. Context over noise.</h2>
          <p style={{ color: "#657184", lineHeight: 1.75, maxWidth: 520 }}>We believe readers deserve reporting that is transparent, carefully checked and easy to understand. Trust is earned one story at a time.</p>
        </div>
        <div style={{ background: "#f3f5f7", padding: 23 }}>
          <h3 style={{ font: "bold 22px Georgia,serif", margin: "0 0 12px" }}>The On Point promise</h3>
          <ul style={{ color: "#657184", lineHeight: 2, paddingLeft: 19, margin: 0 }}>
            <li>Facts checked before publication</li>
            <li>Sources and corrections handled transparently</li>
            <li>No article published without owner approval</li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="newsletter-heading" style={{ margin: "12px 0 32px", padding: "28px", background: "#101f33", color: "#fff", borderTop: "4px solid #c92332" }}>
        <div style={{ maxWidth: 720 }}>
          <span style={{ color: "#f28a93", fontSize: 10, fontWeight: 900, letterSpacing: ".16em" }}>THE ON POINT BRIEFING</span>
          <h2 id="newsletter-heading" style={{ font: "bold clamp(27px,4vw,36px) Georgia,serif", margin: "9px 0" }}>The stories that matter, in your inbox.</h2>
          <p style={{ color: "#d2dce8", lineHeight: 1.7, margin: "0 0 18px" }}>Sign up for a concise daily briefing or a weekly digest. Choose your language and stay informed without the noise.</p>
          <NewsletterSignup />
        </div>
      </section>

      <footer style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", padding: "24px 0", borderTop: "1px solid #dce1e7", fontSize: 11, color: "#657184" }}>
        <span>© 2026 On Point News. All rights reserved.</span>
        <span>Independent reporting. Straight to the point.</span>
        <Link href="/login" style={{ color: "#101f33", fontWeight: 800, textDecoration: "none" }}>NEWSROOM SIGN IN →</Link>
      </footer>
    </main>
  );
}
