-- 1) Supabase > Authentication > Users > Add user (your email and a strong password).
-- 2) Put that email and your name below, then run this in the SQL Editor.
insert into profiles (id, role, full_name) select id, 'admin', 'YOUR NAME' from auth.users where email = 'YOU@EXAMPLE.COM';
insert into authors (profile_id, name, slug) select id, full_name, 'staff' from profiles where role = 'admin';
