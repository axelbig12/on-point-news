import Link from "next/link";
import { Newsletter } from "@/components/news/Newsletter";
import { SectionHeading } from "@/components/news/SectionHeading";
import { StoryCard } from "@/components/news/StoryCard";
import { db, getStories } from "@/lib/data";
import type { Story } from "@/lib/placeholder";

export const revalidate = 60;

const sections = [
  ["world", "World"], ["us", "U.S."], ["politics", "Politics"],
  ["business", "Business"], ["technology", "Technology"],
  ["sports", "Sports"], ["entertainment", "Entertainment"],
] as const;

function Section({ title, stories, href }: { title: string; stories: Story[]; href?: string }) {
  if (!stories.length) return null;
  return (
    <section className="border-t-2 border-navy pt-2">
      <SectionHeading title={title} />
      <div className="divide-y divide-gray">
        {stories.map((story) => <StoryCard key={story.id} {...story} />)}
      </div>
      {href && <Link href={href} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-red-dark hover:underline">More {title} <span aria-hidden> →</span></Link>}
    </section>
  );
}

function FeaturePlaceholder() {
  return (
    <div aria-label="Editorial image placeholder" className="feature-art relative flex aspect-[16/9] items-end overflow-hidden rounded-sm p-5 text-white sm:p-7">
      <div className="absolute inset-0 bg-gradient-to-br from-[#23384b] via-[#526575] to-[#b5a28b]" />
      <div className="absolute -right-8 -top-10 size-64 rounded-full border-[36px] border-white/10" />
      <div className="absolute -bottom-24 left-1/4 size-72 rounded-full border-[44px] border-white/10" />
      <div className="relative max-w-lg">
        <span className="inline-flex bg-red px-2 py-1 text-[11px] font-black uppercase tracking-[.16em]">Top story</span>
        <p className="mt-2 text-sm font-semibold uppercase tracking-[.14em] text-white/80">On Point News · Preview</p>
      </div>
    </div>
  );
}

export default async function Home() {
  const [topStories, latest, world, us, politics, business, technology, sports, entertainment, breaking] = await Promise.all([
    getStories("top", 5), getStories("latest", 4), getStories("world", 3),
    getStories("us", 3), getStories("politics", 3), getStories("business", 3),
    getStories("technology", 3), getStories("sports", 3), getStories("entertainment", 3),
    getStories("breaking", 4),
  ]);
  const [lead, ...secondary] = topStories;
  const sectionFeeds = [
    { title: "World", href: "/world", stories: world },
    { title: "U.S.", href: "/us", stories: us },
    { title: "Politics", href: "/politics", stories: politics },
    { title: "Business", href: "/business", stories: business },
    { title: "Technology", href: "/technology", stories: technology },
    { title: "Sports", href: "/sports", stories: sports },
    { title: "Entertainment", href: "/entertainment", stories: entertainment },
  ];

  return (
    <div className="pb-8">
      {!db && <div className="mt-4 border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"><strong>Preview mode:</strong> sample headlines and article text are placeholders. Connect Supabase and publish verified reporting before launch.</div>}

      <div className="mt-6 flex flex-wrap items-end justify-between gap-2 border-b border-gray pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-red-dark">Independent perspective · Clear reporting</p>
          <h1 className="mt-1 font-headline text-3xl font-bold tracking-tight sm:text-4xl">The stories shaping today.</h1>
        </div>
        <p className="text-sm text-slate">News that gets to the point.</p>
      </div>

      {lead ? (
        <section className="mt-6 grid gap-6 lg:grid-cols-12">
          <article className="lg:col-span-8">
            <Link href={lead.href} className="group block">
              <FeaturePlaceholder />
              <p className="mt-4 text-xs font-black uppercase tracking-[.16em] text-red-dark">{lead.category}</p>
              <h2 className="mt-1 max-w-4xl font-headline text-3xl font-bold leading-[1.08] tracking-tight group-hover:underline sm:text-4xl lg:text-5xl">{lead.headline}</h2>
            </Link>
            <p className="mt-3 text-sm text-slate">{lead.byline}</p>
          </article>
          <aside className="border-t-2 border-navy pt-2 lg:col-span-4 lg:border-l lg:border-t-0 lg:border-gray lg:pl-6">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-2xl font-bold">More top stories</h2>
              <span className="text-xs font-bold uppercase tracking-wider text-red-dark">Latest</span>
            </div>
            <div className="divide-y divide-gray">
              {secondary.map((story) => (
                <article key={story.id} className="py-4 first:pt-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-red-dark">{story.category}</p>
                  <Link href={story.href} className="mt-1 block font-headline text-xl font-bold leading-snug hover:underline">{story.headline}</Link>
                  <p className="mt-2 text-xs text-slate">{story.byline}</p>
                </article>
              ))}
            </div>
          </aside>
        </section>
      ) : <p className="py-10">No published stories yet. Visit the newsroom to publish your first article.</p>}

      {breaking.length > 0 && (
        <section className="mt-8 border-y-2 border-red py-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="bg-red px-2 py-1 text-xs font-black uppercase tracking-wider text-white">Breaking</span>
            <Link href="/breaking" className="text-sm font-bold hover:underline">Follow developing stories <span aria-hidden>→</span></Link>
          </div>
          <div className="mt-2 grid gap-x-5 sm:grid-cols-2 lg:grid-cols-4">
            {breaking.map((story) => <Link key={story.id} href={story.href} className="border-t border-gray py-2 font-semibold leading-snug hover:text-red-dark">{story.headline}</Link>)}
          </div>
        </section>
      )}

      <section className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <SectionHeading title="Latest" />
          <div className="grid gap-x-6 sm:grid-cols-2">
            {latest.map((story) => <StoryCard key={story.id} {...story} />)}
          </div>
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            {sectionFeeds.slice(0, 4).map((feed) => <Section key={feed.title} {...feed} />)}
          </div>
        </div>
        <aside className="space-y-8 lg:col-span-4">
          <div className="border-t-2 border-navy pt-2">
            <SectionHeading title="The briefing" />
            <p className="font-headline text-2xl font-bold leading-tight">A clearer view of the stories that matter.</p>
            <p className="mt-2 text-sm leading-6 text-slate">Explore reporting and analysis across the issues shaping our world. Our newsroom is built around accuracy, context, and transparency.</p>
            <Link href="/world" className="mt-3 inline-flex min-h-11 items-center font-bold text-red-dark hover:underline">Explore the coverage →</Link>
          </div>
          <div className="border-t-2 border-navy pt-2">
            <SectionHeading title="More coverage" />
            <div className="grid grid-cols-2 gap-2">
              {sections.map(([slug, name]) => <Link key={slug} href={`/${slug}`} className="border border-gray px-3 py-3 text-sm font-bold hover:border-red hover:text-red-dark">{name} <span aria-hidden>↗</span></Link>)}
            </div>
          </div>
          <Newsletter />
        </aside>
      </section>
      <div className="mt-10 grid gap-8 border-t border-gray pt-8 sm:grid-cols-3">
        {sectionFeeds.slice(4).map((feed) => <Section key={feed.title} {...feed} />)}
      </div>
    </div>
  );
}
