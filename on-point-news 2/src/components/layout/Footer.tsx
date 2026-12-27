import Link from "next/link";
import { categories } from "@/lib/placeholder";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-12 bg-navy text-white">
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-8">
        <Logo inverse />
        <p>The News. Straight to the Point.</p>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {categories.map(([slug, name]) => <Link key={slug} href={`/${slug}`} className="py-1 hover:underline">{name}</Link>)}
        </nav>
      </div>
    </footer>
  );
}
