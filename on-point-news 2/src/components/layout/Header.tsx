import Link from "next/link";
import { categories } from "@/lib/placeholder";
import { Logo } from "./Logo";

export function Header() {
  return (
    <header className="border-b-4 border-navy">
      <div className="mx-auto max-w-7xl px-4">
        <Link href="/" className="inline-block py-3"><Logo /></Link>
        <nav aria-label="Sections" className="flex gap-5 overflow-x-auto whitespace-nowrap">
          <Link href="/breaking" className="py-3 text-sm font-bold text-red-dark">Breaking News</Link>
          {categories.map(([slug, name]) => (
            <Link key={slug} href={`/${slug}`} className="py-3 text-sm font-semibold hover:text-red-dark">{name}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
