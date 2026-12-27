// Placeholder data only. Phase 6 replaces this with Supabase queries.
export const categories = [
  ["world","World"],["us","US"],["politics","Politics"],["business","Business"],["technology","Technology"],["health","Health"],
  ["sports","Sports"],["entertainment","Entertainment"],["lifestyle","Lifestyle"],["education","Education"],["opinion","Opinion"],
] as const;

export type Story = { id: string; category: string; headline: string; byline: string; href: string };

export const story = (key: string, n: number): Story => {
  const [slug, name] = categories.find(([s]) => s === key) ?? categories[0];
  const id = `${key}-${n}`;
  return { id, category: name, href: `/${slug}/${id}`, headline: `Placeholder ${key} headline ${n} for layout testing`, byline: "Sample author, sample date" };
};
export const list = (category: string, count = 3) => Array.from({ length: count }, (_, i) => story(category, i + 1));
