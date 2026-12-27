-- An admin may approve their own story (solo newsroom). Approval is still an explicit, recorded human action.
create or replace function guard_article() returns trigger language plpgsql security definer set search_path = public as $$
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
    if my_role() is null or my_role() not in ('admin','editor') or (my_role() <> 'admin' and auth.uid() is not distinct from old.created_by) then
      raise exception 'You are not allowed to approve this story';
    end if;
    new.approved_by := auth.uid(); new.approved_at := now();
  end if;
  insert into article_revisions (article_id, snapshot, editor) values (old.id, to_jsonb(old), auth.uid());
  return new;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media','media',true,4000000,array['image/jpeg','image/png','image/webp']);
create policy staff_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.my_role() in ('admin','editor','writer'));
create policy staff_media on public.media for insert to authenticated with check (public.my_role() = 'writer');
