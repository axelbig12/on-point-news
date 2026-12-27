import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function serverDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Add your Supabase values to .env.local first.");
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (all) => { try { all.forEach((c) => store.set(c.name, c.value, c.options)); } catch { /* read-only while rendering; proxy.ts refreshes */ } },
    },
  });
}

export async function requireStaff() {
  const db = await serverDb();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile) redirect("/login?error=This+account+has+no+staff+role");
  return { db, user, role: profile.role as string };
}
