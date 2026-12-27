import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteArticle, saveArticle } from "@/lib/admin/actions";
import { requireStaff } from "@/lib/admin/server";

const box = "block w-full border border-slate p-2";

export default async function Edit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { id } = await params;
  const { error, saved } = await searchParams;
  const { db, role } = await requireStaff();
  const isNew = id === "new";
  const [categories, authors, found] = await Promise.all([
    db.from("categories").select("id,name").order("position"),
    db.from("authors").select("id,name").order("name"),
    isNew ? null : db.from("articles").select("*,sources(name)").eq("id", id).maybeSingle(),
  ]);
  const history = isNew ? [] : (await db.from("workflow_events").select("id,to_status,note,created_at").eq("article_id", id).order("id", { ascending: false }).limit(50)).data ?? [];
  const a: any = found?.data ?? {};
  if (!isNew && !found?.data) notFound();
  const live = a.status === "published" || a.status === "scheduled";
  const canPublish = role === "admin" || role === "editor";
  const field = (name: string, label: string, required = false) => <label>{label}<input name={name} defaultValue={a[name] ?? ""} required={required} className={box} /></label>;
  const button = (intent: string, label: string) => <button name="intent" value={intent} className="min-h-11 border border-navy px-4 font-semibold">{label}</button>;
  return (
    <main className="mx-auto max-w-2xl p-4">
      <Link href="/admin" className="underline">All stories</Link>
      <p className="mt-2">Status: {a.status ?? "new"}</p>
      {error && <p role="alert" className="text-red-dark">{error}</p>}
      {saved && <p role="status">Saved.</p>}
      <form action={saveArticle} key={a.updated_at ?? "new"} className="mt-3 grid gap-3">
        <input type="hidden" name="id" value={isNew ? "" : id} />
        {field("headline", "Headline", true)}{field("subtitle", "Subtitle")}
        <label>Story (blank line between paragraphs)<textarea name="body" rows={14} defaultValue={a.body ?? ""} required className={box} /></label>
        <label>Category<select name="category_id" defaultValue={a.category_id} className={box}>{categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Author<select name="author_id" defaultValue={a.author_id} required className={box}>{authors.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Sources (one per line)<textarea name="sources" defaultValue={a.sources?.map((s: any) => s.name).join("\n")} className={box} /></label>
        <fieldset className="grid gap-2 border border-gray p-3">
          <legend>{a.image_id ? "Replace photo" : "Photo"} (JPG, PNG or WebP, under 4 MB)</legend>
          <input type="file" name="image" accept="image/jpeg,image/png,image/webp" />
          {["alt", "caption", "credit", "license"].map((n) => <input key={n} name={n} placeholder={n === "alt" ? "Description of the photo" : n} aria-label={n} className={box} />)}
        </fieldset>
        {field("seo_title", "SEO title")}{field("seo_description", "SEO description")}
        {live && <label>Add a public correction<textarea name="correction" className={box} /></label>}
        <label><input type="checkbox" name="is_breaking" defaultChecked={a.is_breaking} /> Breaking news</label>
        <label><input type="checkbox" name="is_featured" defaultChecked={a.is_featured} /> Featured story</label>
        {canPublish && (
          <fieldset className="grid gap-2 border border-gray p-3">
            <legend>Before publishing</legend>
            <label><input type="checkbox" name="check_sources" /> Sources are listed and quotes attributed</label>
            <label><input type="checkbox" name="check_facts" /> Names, numbers and dates are checked</label>
            <label><input type="checkbox" name="check_rights" /> I have the right to use any photo</label>
          </fieldset>
        )}
        {canPublish && !live && <label>Schedule for (US Eastern)<input type="datetime-local" name="when" className={box} /></label>}
        <div className="flex flex-wrap gap-2">
          {live ? <>{canPublish && button("save", "Approve and save changes")}{canPublish && button("draft", "Unpublish to draft")}</>
            : <>{button("draft", "Save draft")}{canPublish && button("publish", "Approve and publish")}{canPublish && button("schedule", "Approve and schedule")}</>}
        </div>
      </form>
      {history.length > 0 && (
        <section className="mt-8">
          <h2 className="font-headline text-xl font-bold">History</h2>
          <ul>{history.map((h) => <li key={h.id} className="border-b border-gray py-2 text-sm">{new Date(h.created_at).toLocaleString("en-US", { timeZone: "America/New_York" })} ET: {h.to_status.replace("_", " ")}{h.note && `. ${h.note}`}</li>)}</ul>
        </section>
      )}
      {!isNew && role === "admin" && (
        <form action={deleteArticle} className="mt-8 border-t border-gray pt-3">
          <input type="hidden" name="id" value={id} />
          <label><input type="checkbox" name="confirm" /> Delete this story permanently</label>
          <button className="ml-3 min-h-11 text-red-dark underline">Delete</button>
        </form>
      )}
    </main>
  );
}
