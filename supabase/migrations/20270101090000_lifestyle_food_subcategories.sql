alter table public.categories
  add column if not exists parent_id integer references public.categories(id) on delete set null;

create index if not exists categories_parent_id_position_idx
  on public.categories(parent_id, position);

insert into public.categories (name, slug, position, parent_id)
select 'Food', 'food', 1, lifestyle.id
from public.categories lifestyle
where lifestyle.slug = 'lifestyle'
  and not exists (select 1 from public.categories existing where existing.slug = 'food');

insert into public.categories (name, slug, position, parent_id)
select seed.name, seed.slug, seed.position, food.id
from (values
  ('Recipes', 'food-recipes', 1),
  ('Wine & Whiskey', 'food-wine-whiskey', 2),
  ('Food by Region', 'food-by-region', 3),
  ('Holiday & Seasonal Food', 'food-holidays', 4),
  ('Michelin & Awards', 'food-michelin-awards', 5),
  ('Best Restaurants', 'food-best-restaurants', 6),
  ('Food News & Trends', 'food-news-trends', 7)
) as seed(name, slug, position)
cross join (select id from public.categories where slug = 'food' limit 1) as food
where not exists (select 1 from public.categories existing where existing.slug = seed.slug);
