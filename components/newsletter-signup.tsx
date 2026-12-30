"use client";

import { useActionState } from "react";
import { subscribeToNewsletter, type NewsletterSignupState } from "@/app/newsletter/actions";

const initialState: NewsletterSignupState = { status: "idle", message: "" };

export default function NewsletterSignup() {
  const [state, action, pending] = useActionState(subscribeToNewsletter, initialState);
  return (
    <form action={action} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(130px,.55fr) minmax(130px,.55fr)", gap: 10, alignItems: "end" }}>
      <label style={{ display: "grid", gap: 6, fontSize: 12, fontWeight: 800 }}>
        Email address
        <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" style={{ minHeight: 44, padding: "10px 12px", border: "1px solid #cbd4df", borderRadius: 3, color: "#172334", background: "#fff", width: "100%" }} />
      </label>
      <label style={{ display: "grid", gap: 6, fontSize: 12, fontWeight: 800 }}>
        Frequency
        <select name="frequency" defaultValue="weekly" style={{ minHeight: 44, padding: "10px 12px", border: "1px solid #cbd4df", borderRadius: 3, color: "#172334", background: "#fff", width: "100%" }}>
          <option value="daily">Daily</option><option value="weekly">Weekly</option>
        </select>
      </label>
      <label style={{ display: "grid", gap: 6, fontSize: 12, fontWeight: 800 }}>
        Language
        <select name="language" defaultValue="en" style={{ minHeight: 44, padding: "10px 12px", border: "1px solid #cbd4df", borderRadius: 3, color: "#172334", background: "#fff", width: "100%" }}>
          <option value="en">English</option><option value="es">Español</option><option value="pt">Português</option>
        </select>
      </label>
      <label style={{ gridColumn: "1 / -1", display: "flex", gap: 9, alignItems: "flex-start", color: "#e0e7ef", fontSize: 12, lineHeight: 1.5 }}>
        <input name="consent" type="checkbox" required style={{ marginTop: 3 }} />
        I agree to have my email stored for On Point News newsletter updates. Email delivery and unsubscribe tools are not active yet.
      </label>
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>Leave this field empty<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <button type="submit" disabled={pending} style={{ minHeight: 44, padding: "11px 18px", border: 0, borderRadius: 3, background: "#c92332", color: "#fff", fontWeight: 900, letterSpacing: ".06em", opacity: pending ? .65 : 1 }}>{pending ? "ADDING YOU..." : "SIGN ME UP →"}</button>
        <span aria-live="polite" role={state.status === "error" ? "alert" : "status"} style={{ color: state.status === "error" ? "#ffb8bf" : "#d2dce8", fontSize: 12 }}>{state.message}</span>
      </div>
    </form>
  );
}
