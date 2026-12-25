-- Office mail and files with only the PIN (owner's wish, 25 Dec 2026). Goes with supabase/functions/office-google. Run on the live database 25 Dec 2026.
-- Run after setup-pin.sql. Safe to run again. No browser can read or write any of these tables; only the server function can.
-- Undo: drop table office_link, office_state, office_people, office_log, office_sent; drop function office_who();

-- the one connection to Google. key = Google's long-lived key, locked by the function (AES-GCM); null = ended, the owner connects again
create table if not exists public.office_link (id int primary key check (id = 1), key text, mail text, by text, at timestamptz not null default now());
-- one row for ten minutes while the owner is on Google's page
create table if not exists public.office_state (state text primary key, ver text not null, till bigint not null, by text);
-- what a person may do; no row = nothing. mail = their own address (they see only mail to or from it)
create table if not exists public.office_people (
  co text not null check (co in ('gd','ccf')), sid text not null, mail text not null default '', send boolean not null default false,
  files text not null default '' check (files in ('','some','all')), folders jsonb not null default '[]', uploads boolean not null default false,
  at timestamptz not null default now(), primary key (co, sid));
-- who opened, sent, added, shared or binned what: subject or file name and address, never the words of a mail
create table if not exists public.office_log (id bigint generated always as identity primary key, ts timestamptz not null default now(), co text, sid text, act text, what text, "to" text);
-- one row for a week per mail that was sent with a number of its own (rid), so a repeated request never sends it twice. hash = fingerprint of the mail, never its words; tag = the mark in the mail's head; times in milliseconds
create table if not exists public.office_sent (
  co text not null, sid text not null, rid text not null, st text not null check (st in ('busy','unsure','sent')), hash text not null, tag text not null, id text not null default '',
  first bigint not null, at bigint not null, primary key (co, sid, rid));
create index if not exists office_log_ts on public.office_log (ts desc);

do $$ declare t text; begin
  foreach t in array array['office_link','office_state','office_people','office_log','office_sent'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop; end $$;

-- Who is asking: a crew member's own sign-in, or the person whose PIN was typed on this device in the last 18 hours.
-- The device's own sign-in is never enough, not even the owner's: a studio computer signed in with the owner's address is used by staff too.
-- A person who has to choose a new PIN first, or who is switched off in the staff list, gets nothing. null = nobody.
create or replace function public.office_who() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me text := public.my_staff(); c text; s text; p jsonb;
begin
  if auth.uid() is null then return null; end if;
  if me is not null then c := 'ccf'; s := me;
  else
    select x.co, x.sid into c, s from public.pin_sessions x join public.staff_pins k on k.co = x.co and k.sid = x.sid
     where x.session_id = auth.jwt()->>'session_id' and x.at > now() - interval '18 hours' and not k.must_change;
    if s is null then return null; end if;
  end if;
  p := public._pin_person(c, s);
  if p is null then return null; end if;
  -- both = works for both companies (owner and accounts; the level from setup-read-limits.sql calls accounts 'manager'): reaches the job photos of both, everybody else only their own company's
  return jsonb_build_object('co', c, 'sid', s, 'name', coalesce(p->>'name', ''), 'owner', c = 'gd' and s = 'owner', 'ok', true,
    'both', c = 'gd' and coalesce((select k.level from public.staff_pins k where k.co = c and k.sid = s), '') in ('owner', 'manager'));
end $$;
revoke all on function public.office_who() from public, anon;
grant execute on function public.office_who() to authenticated;
