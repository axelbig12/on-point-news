import Link from "next/link";

type Props = { headline: string; category: string; byline: string; href?: string };

export function StoryCard({ headline, category, byline, href }: Props) {
  return (
    <article className="border-b border-gray py-4">
      <p className="text-sm font-semibold text-red">{category}</p>
      <h3 className="mt-1 font-headline text-xl font-bold leading-snug">
        {href ? <Link href={href} className="hover:underline">{headline}</Link> : headline}
      </h3>
      <p className="mt-2 text-sm text-slate">{byline}</p>
    </article>
  );
}
