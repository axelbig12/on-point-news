"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertAdminWritesAllowed, requireAdmin } from "@/lib/supabase/server";

const value = (form: FormData, key: string) => String(form.get(key) || "").trim();

export async function saveMediaDetails(form: FormData) {
  const { db } = await requireAdmin();
  assertAdminWritesAllowed();
  const id = value(form, "image_id");
  const alt = value(form, "image_alt");
  const description = value(form, "image_description");
  const credit = value(form, "image_credit");
  const license = value(form, "image_license");
  const caption = value(form, "image_caption");

  if (!id) redirect("/admin/media?error=Upload+an+image+or+select+an+existing+record+first");
  if (!alt || !credit || !license || license.toLowerCase() === "not specified") {
    redirect("/admin/media?error=Alt+text,+photo+credit,+and+exact+usage+rights+are+required");
  }

  const { error } = await db.from("media").update({
    alt,
    description: description || null,
    caption: caption || null,
    credit,
    license,
  }).eq("id", id);

  if (error) redirect("/admin/media?error=" + encodeURIComponent(error.message));
  revalidatePath("/admin/media");
  revalidatePath("/admin");
  redirect("/admin/media?saved=1");
}
