create table workflow_events (id bigint generated always as identity primary key, article_id uuid not null references articles on delete cascade,
  actor uuid default auth.uid(), from_status article_status, to_status article_status not null, note text, created_at timestamptz not null default now());
alter table workflow_events enable row level security;
revoke all on workflow_events from anon, authenticated;
grant select, insert on workflow_events to authenticated; -- no update or delete: history is permanent for staff
create policy staff_read on workflow_events for select to authenticated using (my_role() is not null);
create policy staff_add on workflow_events for insert to authenticated with check (my_role() is not null and actor = auth.uid());

create function log_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into workflow_events (article_id, to_status) values (new.id, new.status);
  elsif new.status is distinct from old.status then
    insert into workflow_events (article_id, from_status, to_status) values (new.id, old.status, new.status);
  end if;
  return new;
end $$;
create trigger log_status after insert or update on articles for each row execute function log_status();
