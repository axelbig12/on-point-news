import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export function isPreviewReadOnly() {
  return process.env.VERCEL_ENV === "preview";
}

export function assertAdminWritesAllowed() {
  if (isPreviewReadOnly()) {
    throw new Error("This is a read-only preview. Changes, approvals, publishing, and uploads are disabled until production.");
  }
}

export async function serverDb(rememberMe = false) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured.");
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values: { name: string; value: string; options?: Parameters<typeof store.set>[2] }[]) => {
        try { values.forEach(({ name, value, options }) => store.set(name, value, rememberMe ? { ...options, maxAge: 60 * 60 * 24 * 30 } : options)); } catch {}
      },
    },
  });
}

export async function requireAdmin() {
  const db = await serverDb();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") redirect("/login?error=Admin+access+required");
  return { db, user };
}
