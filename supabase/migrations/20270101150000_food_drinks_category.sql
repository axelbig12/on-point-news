-- Keep Food's public category structure focused on Recipes and Drinks.
-- The former editorial themes are story topics, not navigation categories.
-- Preserve any category that has already been assigned to an article.
delete from public.categories c
where c.slug in (
  'food-wine-whiskey',
  'food-by-region',
  'food-holidays',
  'food-michelin-awards',
  'food-best-restaurants',
  'food-news-trends'
)
and not exists (
  select 1
  from public.articles a
  where a.category_id = c.id
);

insert into public.categories (name, slug, position, parent_id)
select 'Drinks', 'food-drinks', 2, food.id
from public.categories food
where food.slug = 'food'
  and not exists (
    select 1
    from public.categories existing
    where existing.slug = 'food-drinks'
  );
