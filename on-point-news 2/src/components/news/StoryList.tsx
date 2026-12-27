import Link from "next/link";
import type { Story } from "@/lib/placeholder";
import { StoryCard } from "./StoryCard";

export const PAGE_SIZE = 6;

export function StoryList({ stories, page, basePath }: { stories: Story[]; page: number; basePath: string }) {
  if (!stories.length) return <p className="py-8">No stories here yet. <Link href="/" className="underline">Go to the homepage</Link>.</p>;
  const pages = Math.ceil(stories.length / PAGE_SIZE);
  const current = Number.isInteger(page) ? Math.min(Math.max(page, 1), pages) : 1;
  return (
    <>
      <div className="grid gap-x-6 md:grid-cols-2 lg:grid-cols-3">
        {stories.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((s) => <StoryCard key={s.id} {...s} />)}
      </div>
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between py-6">
          {current > 1 ? <Link className="py-2 underline" href={`${basePath}?page=${current - 1}`}>Newer stories</Link> : <span />}
          <span>Page {current} of {pages}</span>
          {current < pages ? <Link className="py-2 underline" href={`${basePath}?page=${current + 1}`}>Older stories</Link> : <span />}
        </nav>
      )}
    </>
  );
}
