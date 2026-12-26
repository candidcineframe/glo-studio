-- Locked bank and card statements that open by themselves (owner's wish, 26 Dec 2026). Goes with supabase/functions/stmt-open.
-- NOT run on the live database yet: needs the owner's yes. Run after setup-read-limits.sql and setup-office-google.sql. Safe to run again.
-- Undo: drop policy "own statements" on storage.objects; drop table stmt_acct, stmt_log; drop function stmt_who();

-- one row per account or card. keys = its passwords, each locked by the function (AES-GCM), newest first. No browser can read or write this table.
create table if not exists public.stmt_acct (
  id uuid primary key, label text not null, bank text not null default '', last4 text not null check (last4 ~ '^\d{4}$'),
  kind text not null check (kind in ('bank','card')), co text not null check (co in ('gd','ccf','me')),
  keys jsonb not null default '[]', at timestamptz, used timestamptz);
-- who added, changed, removed or opened with which account. Never a password, a file name or an amount.
create table if not exists public.stmt_log (id bigint generated always as identity primary key, ts timestamptz not null default now(), sid text, act text, acct uuid);
do $$ declare t text; begin
  foreach t in array array['stmt_acct','stmt_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop; end $$;

-- Who is asking: only a person whose PIN was typed on this device in the last 18 hours (office_who), with the level kept beside the PIN.
-- The device's own sign-in is never enough, not even with the owner's e-mail address.
create or replace function public.stmt_who() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when w is null or w->>'co' <> 'gd' then null else w || jsonb_build_object('level',
    (select level from public.staff_pins where co = 'gd' and sid = w->>'sid')) end from (select public.office_who() w) x $$;
revoke all on function public.stmt_who() from public, anon;
grant execute on function public.stmt_who() to authenticated;

-- The owner's own statements are kept under owner/ in the bucket "files". Restrictive: it only takes away, every other rule stays as it is.
-- (Their lines are records in co/gd/owner/, which setup-read-limits.sql already opens for the owner alone.)
drop policy if exists "own statements" on storage.objects;
create policy "own statements" on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'files' or name !~ '^owner/' or (select public.pin_who()) ~ '^owner[|]');
