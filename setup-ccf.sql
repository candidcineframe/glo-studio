-- Candid Cine Frame: home logins that only see CCF jobs, drives and their own pay.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run again.

create table if not exists public.restricted_users (
  email    text primary key,           -- lower-case login email
  company  text not null default 'ccf',
  staff_id text not null               -- the person's id in CCF Settings → Team
);
alter table public.restricted_users enable row level security;
drop policy if exists "see own row" on public.restricted_users;
create policy "see own row" on public.restricted_users for select to authenticated
  using (email = lower(auth.jwt()->>'email'));
grant select on public.restricted_users to authenticated;

create or replace function public.my_staff() returns text
language sql stable security definer set search_path = public as $$
  select staff_id from public.restricted_users where email = lower(auth.jwt()->>'email') limit 1;
$$;
create or replace function public.can_read(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when public.my_staff() is null then true else
    p like 'co/ccf/jobs/%' or p like 'co/ccf/drives/%' or p like 'co/ccf/cfg/%'
    or p like 'co/ccf/pay/' || public.my_staff() || '/%' end;
$$;
create or replace function public.can_write(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when public.my_staff() is null then true else
    p like 'co/ccf/jobs/%' or p like 'co/ccf/drives/%' end;
$$;
grant execute on function public.my_staff(), public.can_read(text), public.can_write(text) to authenticated;

drop policy if exists "signed-in users read"  on public.docs;
drop policy if exists "signed-in users write" on public.docs;
drop policy if exists "read allowed"   on public.docs;
drop policy if exists "insert allowed" on public.docs;
drop policy if exists "update allowed" on public.docs;
drop policy if exists "delete allowed" on public.docs;
create policy "read allowed"   on public.docs for select to authenticated using (public.can_read(path));
create policy "insert allowed" on public.docs for insert to authenticated with check (public.can_write(path));
create policy "update allowed" on public.docs for update to authenticated using (public.can_write(path)) with check (public.can_write(path));
create policy "delete allowed" on public.docs for delete to authenticated using (public.can_write(path));

-- Home logins can't see customers' NIC / passport forms or GLO DIGITAL's files.
drop policy if exists "studio reads forms"  on public.forms;
drop policy if exists "studio clears forms" on public.forms;
create policy "studio reads forms"  on public.forms for select to authenticated using (public.my_staff() is null);
create policy "studio clears forms" on public.forms for delete to authenticated using (public.my_staff() is null);
drop policy if exists "signed-in read files"   on storage.objects;
drop policy if exists "signed-in upload files" on storage.objects;
create policy "signed-in read files"   on storage.objects for select to authenticated using (bucket_id = 'files' and public.my_staff() is null);
create policy "signed-in upload files" on storage.objects for insert to authenticated with check (bucket_id = 'files' and public.my_staff() is null);

-- Link Harishanth's home login (create the user first under Authentication → Users):
insert into public.restricted_users (email, company, staff_id)
values ('harishanth@candidcineframe.com', 'ccf', 'harishanth')
on conflict (email) do update set staff_id = excluded.staff_id;
insert into public.restricted_users (email, company, staff_id)
values ('jeyaprakash@candidcineframe.com', 'ccf', 'prakash')
on conflict (email) do update set staff_id = excluded.staff_id;
