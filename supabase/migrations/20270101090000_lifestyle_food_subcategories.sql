alter table public.categories
  add column if not exists parent_id integer references public.categories(id) on delete set null;

create index if not exists categories_parent_id_position_idx
  on public.categories(parent_id, position);

insert into public.categories (name, slug, position, parent_id)
select seed.name, seed.slug, seed.position, parent.id
from (values
  ('Recipes', 'food-recipes', 1),
  ('Wine & Whiskey', 'food-wine-whiskey', 2),
  ('Food by Region', 'food-by-region', 3),
  ('Holiday & Seasonal Food', 'food-holidays', 4),
  ('Michelin & Awards', 'food-michelin-awards', 5),
  ('Best Restaurants', 'food-best-restaurants', 6),
  ('Food News & Trends', 'food-news-trends', 7)
) as seed(name, slug, position)
cross join (select id from public.categories where slug = 'lifestyle' limit 1) as parent
where not exists (select 1 from public.categories existing where existing.slug = seed.slug);
