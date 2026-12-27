import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Share } from "@/components/article/Share";
import { SectionHeading } from "@/components/news/SectionHeading";
import { StoryCard } from "@/components/news/StoryCard";
import { db, getArticle, getStories } from "@/lib/data";

type Props = { params: Promise<{ category: string; slug: string }> };
const date = (iso: string) => new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeStyle: "short", timeZone: "America/New_York" }).format(new Date(iso)) + " ET";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, slug } = await params;
  const a = await getArticle(category, slug);
  if (!a) return {};
  // Placeholder pages must not be indexed.
  return { title: a.seoTitle, description: a.seoDescription, robots: db ? undefined : { index: false } };
}

export default async function ArticlePage({ params }: Props) {
  const { category, slug } = await params;
  const a = await getArticle(category, slug);
  if (!a) notFound();
  const related = (await getStories(a.category, 4)).filter((s) => !s.href.endsWith(`/${slug}`)).slice(0, 3);
  return (
    <div className="mx-auto max-w-2xl">
      <article>
        <Link href={`/${a.category}`} className="mt-4 inline-block font-semibold text-red-dark">{a.categoryName}</Link>
        <h1 className="font-headline text-3xl font-bold leading-tight md:text-5xl">{a.headline}</h1>
        <p className="mt-3 text-xl text-slate">{a.subtitle}</p>
        <p className="mt-4 text-sm">By {a.author}</p>
        <p className="text-sm text-slate">
          Published <time dateTime={a.published}>{date(a.published)}</time><br />
          Updated <time dateTime={a.updated}>{date(a.updated)}</time>
        </p>
        <div className="my-3"><Share title={a.headline} /></div>
        {a.image && <figure><img src={a.image.src} alt={a.image.alt} className="w-full" /><figcaption className="mt-1 text-sm text-slate">{a.image.caption}</figcaption></figure>}
        {!db && <div className="grid aspect-video place-items-center bg-gray text-slate">Photo placeholder</div>}
        {!db && <p className="mt-1 text-sm text-slate">Caption and photo credit appear here.</p>}
        <div className="mt-6 space-y-5 text-lg leading-relaxed">{a.body.map((p) => <p key={p}>{p}</p>)}</div>
        {a.correction && <aside className="mt-6 border-l-4 border-red bg-gray p-3"><strong>Correction:</strong> {a.correction}</aside>}
        {a.sources.length > 0 && <p className="mt-4 text-sm"><strong>Sources:</strong> {a.sources.join(", ")}</p>}
        <ul aria-label="Tags" className="mt-3 flex flex-wrap gap-2">{a.tags.map((t) => <li key={t} className="bg-gray px-3 py-1 text-sm">{t}</li>)}</ul>
      </article>
      <section className="mt-10">
        <SectionHeading title="Related stories" />
        {related.map((s) => <StoryCard key={s.id} {...s} />)}
      </section>
    </div>
  );
}
