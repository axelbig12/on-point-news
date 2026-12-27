"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff, serverDb } from "./server";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const fail = (path: string, message: string): never => redirect(`${path}?error=${encodeURIComponent(message)}`);

export async function signIn(form: FormData) {
  const db = await serverDb();
  const { error } = await db.auth.signInWithPassword({ email: text(form, "email"), password: text(form, "password") });
  if (error) fail("/login", error.message);
  redirect("/admin");
}

export async function signOut() {
  await (await serverDb()).auth.signOut();
  redirect("/login");
}

// Reads a datetime-local value as US Eastern time.
function eastern(value: string) {
  const zone = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", timeZoneName: "longOffset" })
    .formatToParts(new Date(value + "Z")).find((p) => p.type === "timeZoneName")!.value.slice(3) || "+00:00";
  return new Date(`${value}:00${zone}`).toISOString();
}

export async function saveArticle(form: FormData) {
  const { db } = await requireStaff();
  let id = text(form, "id");
  const intent = text(form, "intent");
  const back = `/admin/${id || "new"}`;
  if (intent === "schedule" && !text(form, "when")) fail(back, "Choose a date and time to schedule.");

  // Anything that puts words in front of readers needs the checklist.
  const current = id ? (await db.from("articles").select("status").eq("id", id).maybeSingle()).data?.status : null;
  const goesLive = intent === "publish" || intent === "schedule" || (intent === "save" && (current === "published" || current === "scheduled"));
  if (goesLive) {
    if (!["check_sources", "check_facts", "check_rights"].every((k) => form.has(k))) fail(back, "Complete the pre-publish checklist.");
    if (!text(form, "sources")) fail(back, "Add at least one source before publishing.");
  }

  const row: Record<string, unknown> = {
    headline: text(form, "headline"), subtitle: text(form, "subtitle") || null, body: text(form, "body").replace(/\r\n/g, "\n"),
    category_id: Number(text(form, "category_id")), author_id: text(form, "author_id"),
    seo_title: text(form, "seo_title") || null, seo_description: text(form, "seo_description") || null,
    is_breaking: form.has("is_breaking"), is_featured: form.has("is_featured"),
  };

  const file = form.get("image") as File | null;
  if (file?.size) {
    const alt = text(form, "alt"), credit = text(form, "credit"), license = text(form, "license");
    if (!alt || !credit || !license) fail(back, "A photo needs a description, credit and license.");
    const path = `${crypto.randomUUID()}.${file.type.split("/")[1]}`;
    const up = await db.storage.from("media").upload(path, file);
    if (up.error) fail(back, up.error.message);
    const media = await db.from("media").insert({ path, alt, credit, license, caption: text(form, "caption") || null }).select("id").single();
    if (media.error) fail(back, media.error.message);
    row.image_id = media.data!.id;
  }

  if (id) {
    if (intent === "draft") row.status = "draft";
    const { error } = await db.from("articles").update(row).eq("id", id).select("id").single();
    if (error) fail(back, error.message);
  } else {
    const slug = row.headline!.toString().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
    const { data, error } = await db.from("articles").insert({ ...row, slug: `${slug}-${crypto.randomUUID().slice(0, 4)}` }).select("id").single();
    if (error) fail(back, error.message);
    id = data!.id;
  }
  const page = `/admin/${id}`;

  if (intent === "publish" || intent === "schedule") {
    const approved = await db.from("articles").update({ status: "approved" }).eq("id", id).select("id").single();
    if (approved.error) fail(page, approved.error.message);
    const { error } = await db.from("articles").update({
      status: intent === "publish" ? "published" : "scheduled",
      publish_at: intent === "publish" ? new Date().toISOString() : eastern(text(form, "when")),
    }).eq("id", id).select("id").single();
    if (error) fail(page, error.message);
  }

  const sources = text(form, "sources").split("\n").map((s) => s.trim()).filter(Boolean);
  const cleared = await db.from("sources").delete().eq("article_id", id);
  if (!cleared.error && sources.length) await db.from("sources").insert(sources.map((name) => ({ article_id: id, name })));
  if (text(form, "correction")) await db.from("corrections").insert({ article_id: id, note: text(form, "correction") });

  if (goesLive) {
    const { data } = await db.from("articles").select("status").eq("id", id).single();
    const logged = await db.from("workflow_events").insert({ article_id: id, to_status: data!.status, note: "Checklist confirmed: sources, facts, photo rights" });
    if (logged.error) fail(page, logged.error.message);
  }

  revalidatePath("/", "layout");
  redirect(`${page}?saved=1`);
}

export async function deleteArticle(form: FormData) {
  const { db, role } = await requireStaff();
  const id = text(form, "id");
  if (role !== "admin") fail(`/admin/${id}`, "Only an admin can delete.");
  if (!form.has("confirm")) fail(`/admin/${id}`, "Tick the box to confirm deletion.");
  const { error } = await db.from("articles").delete().eq("id", id);
  if (error) fail(`/admin/${id}`, error.message);
  revalidatePath("/", "layout");
  redirect("/admin");
}
