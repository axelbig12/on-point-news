import { categories } from "./placeholder";

// Placeholder article. Phase 6 loads published articles from Supabase instead.
export function getArticle(category: string, slug: string) {
  const match = categories.find(([s]) => s === category);
  const parts = /^([a-z-]+)-(\d{1,2})$/.exec(slug);
  if (!match || !parts) return null;
  const [, key, n] = parts;
  const owner = categories.find(([s]) => s === key)?.[0] ?? "world";
  if (owner !== category) return null;
  const headline = `Placeholder ${key} headline ${n} for layout testing`;
  return {
    category: match[0], categoryName: match[1], headline,
    subtitle: "Placeholder subtitle that adds one line of context.",
    seoTitle: headline, seoDescription: "Placeholder article for layout testing.",
    author: "Sample author",
    published: "2026-01-01T09:00:00-05:00", updated: "2026-01-01T11:30:00-05:00",
    body: Array.from({ length: 4 }, (_, i) => `Placeholder paragraph ${i + 1}. This text shows line length and spacing and reports nothing real.`),
    tags: ["Sample tag", "Layout test"],
    sources: ["Placeholder source name"],
    correction: "Placeholder correction note, showing how changes are disclosed.",
  };
}
