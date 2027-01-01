alter table public.articles
  add column if not exists recipe_data jsonb;

comment on column public.articles.recipe_data is
  'Optional structured recipe/drink card data for Food articles; null for ordinary news stories.';
