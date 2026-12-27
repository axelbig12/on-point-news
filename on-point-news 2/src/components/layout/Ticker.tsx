"use client";
import { useEffect, useState } from "react";

export function Ticker({ items }: { items: string[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || items.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), 5000);
    return () => clearInterval(id);
  }, [paused, items.length]);
  if (!items.length) return null;
  return (
    <div className="bg-red text-white">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4">
        <strong>Breaking</strong>
        <p className="flex-1 py-2 text-sm">{items[index % items.length]}</p>
        <button type="button" onClick={() => setPaused(!paused)} className="min-h-11 text-sm underline">
          {paused ? "Play" : "Pause"}
        </button>
      </div>
    </div>
  );
}
