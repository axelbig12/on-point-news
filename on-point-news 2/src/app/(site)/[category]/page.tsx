import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StoryList } from "@/components/news/StoryList";
import { getStories } from "@/lib/data";
import { descriptions } from "@/lib/categories";
import { categories } from "@/lib/placeholder";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<{ page?: string }> };
const find = (slug: string) => categories.find(([s]) => s === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const match = find((await params).category);
  return match ? { title: `${match[1]} | On Point News`, description: descriptions[match[0]] } : {};
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  const match = find(category);
  if (!match) notFound();
  const page = Number((await searchParams).page ?? 1);
  const [lead, ...rest] = await getStories(category, 61);
  return (
    <>
      <header className="mt-6 border-t-4 border-navy pt-2">
        <h1 className="font-headline text-4xl font-bold">{match[1]}</h1>
        <p className="text-slate">{descriptions[category]}</p>
      </header>
      {lead && !(page > 1) && (
        <article className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="grid aspect-video place-items-center bg-gray text-slate">Photo placeholder</div>
          <h2 className="font-headline text-2xl font-bold lg:text-4xl"><Link href={lead.href} className="hover:underline">{lead.headline}</Link></h2>
        </article>
      )}
      <StoryList stories={rest} page={page} basePath={`/${category}`} />
    </>
  );
}
