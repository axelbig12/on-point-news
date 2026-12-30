"use server";

import { publicDb } from "@/lib/supabase/public";

export type NewsletterSignupState = { status: "idle" | "success" | "error"; message: string };

export async function subscribeToNewsletter(_previous: NewsletterSignupState, formData: FormData): Promise<NewsletterSignupState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const frequency = String(formData.get("frequency") || "weekly");
  const language = String(formData.get("language") || "en");
  const consent = formData.get("consent") === "on";
  const honeypot = String(formData.get("website") || "");

  if (honeypot) return { status: "success", message: "Thanks. Your signup has been received." };
  if (!consent) return { status: "error", message: "Please confirm your consent to subscribe." };
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: "error", message: "Enter a valid email address." };
  if (!["daily", "weekly"].includes(frequency) || !["en", "es", "pt"].includes(language)) return { status: "error", message: "Please choose a valid newsletter option." };

  try {
    const db = publicDb();
    const { data, error } = await db.rpc("subscribe_newsletter", { p_email: email, p_frequency: frequency, p_language: language });
    if (error || data !== true) return { status: "error", message: "We couldn't save your signup right now. Please try again later." };
  } catch {
    return { status: "error", message: "We couldn't save your signup right now. Please try again later." };
  }
  return { status: "success", message: "Thanks! Your signup is saved. Newsletter emails are not being sent yet." };
}
