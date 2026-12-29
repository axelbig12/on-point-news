"use client";

import { useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";

export default function ArticleViewTracker({ articleId }: { articleId: string }) {
  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
    );

    let sessionId = window.localStorage.getItem("opn_analytics_session");
    if (!sessionId) {
      sessionId = window.crypto.randomUUID();
      window.localStorage.setItem("opn_analytics_session", sessionId);
    }

    const ua = navigator.userAgent;
    const device_type = /ipad|tablet/i.test(ua) ? "tablet" : /mobile|iphone|android/i.test(ua) ? "mobile" : "desktop";
    let referrer: string | null = null;
    try {
      referrer = document.referrer ? new URL(document.referrer).hostname : null;
    } catch {
      referrer = null;
    }

    const record = (event_type: "page_view" | "engaged_10s" | "scroll_50" | "scroll_90") => {
      void supabase.from("article_analytics_events").insert({
        article_id: articleId,
        session_id: sessionId,
        event_type,
        device_type,
        referrer,
      });
    };

    record("page_view");
    const engagedTimer = window.setTimeout(() => record("engaged_10s"), 10000);
    let hit50 = false;
    let hit90 = false;
    const onScroll = () => {
      const height = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
      const progress = (window.scrollY + window.innerHeight) / Math.max(height, 1);
      if (!hit50 && progress >= 0.5) {
        hit50 = true;
        record("scroll_50");
      }
      if (!hit90 && progress >= 0.9) {
        hit90 = true;
        record("scroll_90");
      }
      if (hit50 && hit90) window.removeEventListener("scroll", onScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      window.clearTimeout(engagedTimer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [articleId]);

  return null;
}
