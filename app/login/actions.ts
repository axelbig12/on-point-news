"use server";
import { redirect } from "next/navigation";
import { serverDb } from "@/lib/supabase/server";

export async function signIn(form: FormData) {
  const rememberMe = form.get("rememberMe") === "on";
  const db = await serverDb(rememberMe);
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) redirect("/login?error=" + encodeURIComponent(error.message));
  redirect("/admin");
}
export async function signOut() {
  const db = await serverDb();
  await db.auth.signOut();
  redirect("/login");
}
