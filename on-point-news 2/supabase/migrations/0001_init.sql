create type user_role as enum ('admin','editor','fact_checker','writer');
create type article_status as enum ('draft','in_review','approved','scheduled','published','archived');

create table profiles (id uuid primary key references auth.users on delete cascade, role user_role not null, full_name text not null);
create table authors (id uuid primary key default gen_random_uuid(), profile_id uuid references profiles, name text not null, slug text unique not null, bio text);
create table categories (id int generated always as identity primary key, slug text unique not null, name text not null, position int not null);
create table media (id uuid primary key default gen_random_uuid(), path text not null, alt text not null, caption text, credit text not null, license text not null);
create table articles (
  id uuid primary key default gen_random_uuid(),
  headline text not null, subtitle text, slug text not null, body text not null default '',
  status article_status not null default 'draft',
  category_id int not null references categories, author_id uuid not null references authors, image_id uuid references media,
  seo_title text, seo_description text, is_breaking boolean not null default false, is_featured boolean not null default false,
  publish_at timestamptz, updated_at timestamptz not null default now(),
  created_by uuid references profiles, approved_by uuid references profiles, approved_at timestamptz,
  unique (category_id, slug),
  check (status not in ('scheduled','published') or (approved_by is not null and publish_at is not null))
);
create index on articles (status, publish_at desc);
create table article_revisions (id bigint generated always as identity primary key, article_id uuid not null references articles on delete cascade, snapshot jsonb not null, editor uuid, created_at timestamptz default now());
create table tags (id int generated always as identity primary key, name text unique not null);
create table article_tags (article_id uuid references articles on delete cascade, tag_id int references tags on delete cascade, primary key (article_id, tag_id));
create table sources (id uuid primary key default gen_random_uuid(), article_id uuid not null references articles on delete cascade, name text not null, url text, internal_note text);
create table corrections (id uuid primary key default gen_random_uuid(), article_id uuid not null references articles on delete cascade, note text not null, created_at timestamptz default now());
create table fact_checks (id uuid primary key default gen_random_uuid(), article_id uuid not null references articles on delete cascade, claim text not null, result text not null, checker uuid references profiles default auth.uid(), created_at timestamptz default now());
create table newsletter_subscribers (id uuid primary key default gen_random_uuid(), email text unique not null, consented_at timestamptz not null, confirmed_at timestamptz);
create table article_views_daily (article_id uuid references articles on delete cascade, day date, views int not null default 0, primary key (article_id, day));

create function my_role() returns user_role language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() $$;

-- Editorial rules: human approval by someone other than the creator.
create function guard_article() returns trigger language plpgsql security definer set search_path = public as $$
declare changed boolean := false;
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if new.status not in ('draft','in_review') then raise exception 'New stories start as draft or in review'; end if;
    new.created_by := auth.uid(); new.approved_by := null; new.approved_at := null;
    return new;
  end if;
  new.created_by := old.created_by; new.approved_by := old.approved_by; new.approved_at := old.approved_at;
  if new.status in ('scheduled','published') and old.status not in ('approved','scheduled','published') then
    raise exception 'A story must be approved first';
  end if;
  changed := (new.headline, new.subtitle, new.body, new.image_id) is distinct from (old.headline, old.subtitle, old.body, old.image_id);
  if new.status in ('draft','in_review') then
    new.approved_by := null; new.approved_at := null;
  elsif new.status <> 'archived' and (old.status in ('draft','in_review','archived') or changed) then
    if my_role() is null or my_role() not in ('admin','editor') or auth.uid() is not distinct from old.created_by then
      raise exception 'Approval needs an editor who did not create the story';
    end if;
    new.approved_by := auth.uid(); new.approved_at := now();
  end if;
  insert into article_revisions (article_id, snapshot, editor) values (old.id, to_jsonb(old), auth.uid());
  return new;
end $$;
create trigger guard_article before insert or update on articles for each row execute function guard_article();

do $$ declare t text; begin
  foreach t in array array['profiles','authors','categories','media','articles','article_revisions','tags','article_tags','sources','corrections','fact_checks','newsletter_subscribers','article_views_daily'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;

-- Public (anon) access: only safe columns and published work.
grant select on authors, categories, media, tags, article_tags, corrections to anon;
grant select (id, headline, subtitle, slug, body, status, category_id, author_id, image_id, seo_title, seo_description, is_breaking, is_featured, publish_at, updated_at) on articles to anon;
grant select (id, article_id, name, url) on sources to anon;
create function is_public(a uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from articles where id = a and status = 'published' and publish_at <= now()) $$;
create policy public_read on articles for select using (status = 'published' and publish_at <= now());
create policy public_read on authors for select using (true);
create policy public_read on categories for select using (true);
create policy public_read on media for select using (true);
create policy public_read on tags for select using (true);
create policy public_read on article_tags for select using (is_public(article_id));
create policy public_read on sources for select using (is_public(article_id));
create policy public_read on corrections for select using (is_public(article_id));

-- Staff access
do $$ declare t text; begin
  foreach t in array array['authors','categories','media','articles','article_revisions','tags','article_tags','sources','corrections','fact_checks','article_views_daily'] loop
    execute format('create policy staff_read on %I for select to authenticated using (my_role() is not null)', t);
  end loop;
  foreach t in array array['authors','categories','media','tags','article_tags','sources','corrections'] loop
    execute format('create policy editor_write on %I for all to authenticated using (my_role() in (''admin'',''editor'')) with check (my_role() in (''admin'',''editor''))', t);
  end loop;
end $$;
create policy own_or_admin on profiles for select to authenticated using (id = auth.uid() or my_role() = 'admin');
create policy admin_write on profiles for all to authenticated using (my_role() = 'admin') with check (my_role() = 'admin');
create policy admin_all on newsletter_subscribers for all to authenticated using (my_role() = 'admin') with check (my_role() = 'admin');
create policy staff_insert on articles for insert to authenticated with check (my_role() in ('admin','editor','writer'));
create policy editor_update on articles for update to authenticated using (my_role() in ('admin','editor'));
create policy writer_update on articles for update to authenticated
  using (my_role() = 'writer' and created_by = auth.uid() and status in ('draft','in_review'))
  with check (status in ('draft','in_review'));
create policy admin_delete on articles for delete to authenticated using (my_role() = 'admin');
create policy checker_insert on fact_checks for insert to authenticated with check (my_role() in ('admin','editor','fact_checker') and checker = auth.uid());

insert into categories (slug, name, position) values
('world','World',1),('us','US',2),('politics','Politics',3),('business','Business',4),('technology','Technology',5),('health','Health',6),
('sports','Sports',7),('entertainment','Entertainment',8),('lifestyle','Lifestyle',9),('education','Education',10),('opinion','Opinion',11);

create extension if not exists pg_cron;
select cron.schedule('publish-due', '* * * * *', $$update public.articles set status = 'published' where status = 'scheduled' and publish_at <= now()$$);
