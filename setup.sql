-- GLO Studio — database setup for Supabase
-- Paste this whole file into Supabase → SQL Editor → New query → Run. Safe to run again.

-- 1. All records live in one table, one row per record ("document").
create table if not exists public.docs (
  path        text primary key,          -- e.g. co/gd/orders/abc123
  coll        text not null,             -- e.g. co/gd/orders
  data        jsonb not null,
  ts          text,                      -- record date, used to load recent records first
  updated_at  timestamptz default now()
);
create index if not exists docs_coll_ts on public.docs (coll, ts);
create index if not exists docs_form_token on public.docs ((data->'app'->>'token')) where data ? 'app';

alter table public.docs enable row level security;
drop policy if exists "signed-in users read"  on public.docs;
drop policy if exists "signed-in users write" on public.docs;
create policy "signed-in users read"  on public.docs for select to authenticated using (true);
create policy "signed-in users write" on public.docs for all    to authenticated using (true) with check (true);
-- Only two accounts can sign in (owner + studio device). Turn OFF public sign-ups (README step 3).

-- 2. Customer application forms (NIC / passport details sent from the customer's phone).
create table if not exists public.forms (
  id         bigint generated always as identity primary key,
  token      text not null,
  data       jsonb not null,
  created_at timestamptz default now()
);
alter table public.forms enable row level security;

-- A form can only be sent for an order that is actually waiting for one.
create or replace function public.valid_form_token(t text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.docs
    where data->'app'->>'token' = t and data->'app'->>'status' = 'waiting'
  ) and (select count(*) from public.forms where token = t) < 3;
$$;
revoke all on function public.valid_form_token(text) from public;
grant execute on function public.valid_form_token(text) to anon, authenticated;

drop policy if exists "customer sends form" on public.forms;
drop policy if exists "studio reads forms"  on public.forms;
drop policy if exists "studio clears forms" on public.forms;
create policy "customer sends form" on public.forms for insert to anon, authenticated
  with check (public.valid_form_token(token) and length(data::text) < 4000);
create policy "studio reads forms"  on public.forms for select to authenticated using (true);
create policy "studio clears forms" on public.forms for delete to authenticated using (true);

-- 2b. Let the app reach the tables. New Supabase projects (from May 2026) don't do this automatically.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant select, insert, delete on public.forms to authenticated;
grant insert on public.forms to anon;
grant usage, select on all sequences in schema public to anon, authenticated;

-- 3. Live updates between counter, studio PCs and phones.
do $$ begin
  begin alter publication supabase_realtime add table public.docs;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.forms; exception when duplicate_object then null; end;
end $$;

-- 4. Private storage for bills, invoices and bank receipts.
insert into storage.buckets (id, name, public) values ('files', 'files', false)
  on conflict (id) do nothing;
drop policy if exists "signed-in read files"   on storage.objects;
drop policy if exists "signed-in upload files" on storage.objects;
create policy "signed-in read files"   on storage.objects for select to authenticated using (bucket_id = 'files');
create policy "signed-in upload files" on storage.objects for insert to authenticated with check (bucket_id = 'files');
