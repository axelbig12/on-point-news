import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const STAGING_SUPABASE_URL = "https://izebwrbmycipnlnwcvlk.supabase.co";

function isIsolatedStagingPreview() {
  return process.env.VERCEL_ENV === "preview"
    && process.env.ON_POINT_STAGING_WRITES === "true"
    && process.env.NEXT_PUBLIC_SUPABASE_URL === STAGING_SUPABASE_URL;
}

export function isPreviewReadOnly() {
  return process.env.VERCEL_ENV === "preview" && !isIsolatedStagingPreview();
}

export function assertAdminWritesAllowed() {
  if (process.env.VERCEL_ENV === "preview" && !isIsolatedStagingPreview()) {
    throw new Error("This preview is read-only. Writes are enabled only for the isolated On Point News staging database.");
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
