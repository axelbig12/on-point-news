"use client";

import { useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";

type AnalyticsEvent = "page_view" | "engaged_10s" | "scroll_50" | "scroll_90";

export default function ArticleViewTracker({ articleId }: { articleId: string }) {
  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error("[On Point News analytics] Supabase browser configuration is missing.");
      return;
    }

    let supabase: ReturnType<typeof createBrowserClient>;
    try {
      supabase = createBrowserClient(supabaseUrl, supabaseKey);
    } catch (error) {
      console.error("[On Point News analytics] Could not initialize the browser client.", error);
      return;
    }

    const createSessionId = () =>
      window.crypto?.randomUUID?.() ??
      `opn-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    let sessionId: string;
    try {
      sessionId = window.localStorage.getItem("opn_analytics_session") || createSessionId();
      window.localStorage.setItem("opn_analytics_session", sessionId);
    } catch {
      // Tracking should still work when browser storage is blocked.
      sessionId = createSessionId();
    }

    const ua = navigator.userAgent;
    const device_type = /ipad|tablet/i.test(ua)
      ? "tablet"
      : /mobile|iphone|android/i.test(ua)
        ? "mobile"
        : "desktop";

    let referrer: string | null = null;
    try {
      referrer = document.referrer ? new URL(document.referrer).hostname : null;
    } catch {
      referrer = null;
    }

    const record = (event_type: AnalyticsEvent) => {
      void (async () => {
        try {
          const { error } = await supabase.from("article_analytics_events").insert({
            article_id: articleId,
            session_id: sessionId,
            event_type,
            device_type,
            referrer,
          });

          if (error) {
            console.error("[On Point News analytics] Event insert failed.", {
              event_type,
              code: error.code,
              message: error.message,
            });
          }
        } catch (error) {
          console.error("[On Point News analytics] Event request failed.", {
            event_type,
            error,
          });
        }
      })();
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
