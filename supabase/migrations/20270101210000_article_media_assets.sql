-- Article-level supporting media: inline/gallery photos and external video embeds.
-- The existing featured image remains articles.image_id; this table stores additional assets.
create table if not exists public.article_media (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  media_id uuid references public.media(id) on delete restrict,
  asset_type text not null check (asset_type in ('image','video')),
  placement text not null check (placement in ('inline','gallery','video')),
  sort_order integer not null default 0,
  paragraph_index integer not null default 1 check (paragraph_index >= 1),
  external_url text,
  caption text,
  created_at timestamptz not null default now(),
  constraint article_media_asset_source_check check (
    (asset_type = 'image' and media_id is not null and external_url is null and placement in ('inline','gallery'))
    or
    (asset_type = 'video' and media_id is null and external_url is not null and placement = 'video')
  )
);

create index if not exists article_media_article_order_idx
  on public.article_media(article_id, placement, sort_order, paragraph_index);

alter table public.article_media enable row level security;

grant select on public.article_media to anon, authenticated;
grant insert, update, delete on public.article_media to authenticated;

create policy "public_read_published_article_media"
  on public.article_media for select to anon, authenticated
  using (
    exists (
      select 1 from public.articles a
      where a.id = article_media.article_id
        and a.status = 'published'
        and a.publish_at <= now()
    )
    or (auth.uid() is not null and public.my_role() is not null)
  );

create policy "editor_manage_article_media"
  on public.article_media for all to authenticated
  using (public.my_role() = any (array['admin'::public.user_role, 'editor'::public.user_role]))
  with check (public.my_role() = any (array['admin'::public.user_role, 'editor'::public.user_role]));

comment on table public.article_media is 'Additional article images and externally hosted video embeds; featured image remains articles.image_id.';
comment on column public.article_media.paragraph_index is 'For inline images, insert after this numbered body paragraph.';
