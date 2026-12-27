import type { Metadata } from "next";
import { StoryList } from "@/components/news/StoryList";
import { getStories } from "@/lib/data";

export const metadata: Metadata = { title: "Breaking News | On Point News", description: "Developing stories." };

export default async function Breaking({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Number((await searchParams).page ?? 1);
  return (
    <>
      <h1 className="mt-6 border-t-4 border-red pt-2 font-headline text-4xl font-bold">Breaking News</h1>
      <StoryList stories={await getStories("breaking", 60)} page={page} basePath="/breaking" />
    </>
  );
}
