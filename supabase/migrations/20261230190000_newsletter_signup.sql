alter table public.newsletter_subscribers
  add column if not exists frequency text not null default 'weekly'
    check (frequency in ('daily', 'weekly')),
  add column if not exists language text not null default 'en'
    check (language in ('en', 'es', 'pt')),
  add column if not exists unsubscribed_at timestamptz;

create or replace function public.subscribe_newsletter(
  p_email text,
  p_frequency text,
  p_language text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  normalized_email text := lower(trim(coalesce(p_email, '')));
begin
  if length(normalized_email) > 254
     or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or p_frequency is null
     or p_frequency not in ('daily', 'weekly')
     or p_language is null
     or p_language not in ('en', 'es', 'pt') then
    return false;
  end if;

  insert into public.newsletter_subscribers (email, consented_at, frequency, language)
  values (normalized_email, now(), p_frequency, p_language)
  on conflict (email) do update
    set consented_at = excluded.consented_at,
        frequency = excluded.frequency,
        language = excluded.language,
        confirmed_at = null,
        unsubscribed_at = null;

  return true;
end;
$$;

revoke all on function public.subscribe_newsletter(text, text, text) from public;
grant execute on function public.subscribe_newsletter(text, text, text) to anon, authenticated;
