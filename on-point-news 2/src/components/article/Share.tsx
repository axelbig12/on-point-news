"use client";
import { useState } from "react";

export function Share({ title }: { title: string }) {
  const [message, setMessage] = useState("");
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); setMessage("Link copied"); }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setMessage("Couldn’t share. Copy the address from your browser.");
    }
  }
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={share} className="min-h-11 rounded-sm border border-navy px-5 font-semibold">Share</button>
      <span role="status" className="text-sm">{message}</span>
    </div>
  );
}
