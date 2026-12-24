-- GLO Studio · Hand Over Counter (24 Dec 2026). Run after setup-staff-apps.sql, in the Supabase SQL editor (empty the box first). Safe to run twice.
-- Who holds the counter, the same rule as counterPerson() in app.js:
--   1. the owner, while he has taken it over (co/gd/live/counter)
--   2. today's hand over (co/gd/live/duty), until that person goes to lunch, takes a break or clocks out
--   3. the first person of the counter order who is clocked in, as always
-- counter_hand() is the only way to change the hand over. Every change of holder, also the automatic ones, goes into counter_log.
-- Undo: drop trigger docs_counter_guard on public.docs; drop trigger docs_counter_guard_del on public.docs;
--   drop trigger docs_counter_log on public.docs; drop trigger docs_counter_log_del on public.docs;
--   drop function public.counter_hand(text, numeric, numeric), public.counter_history(text), public.counter_guard(), public.counter_note(),
--   public._counter_now(), public._counter_order(), public._at_work(text); delete from public.docs where path = 'co/gd/live/duty'; drop table public.counter_log;

create table if not exists public.counter_log(
  id bigint generated always as identity primary key, ts timestamptz not null default now(),
  holder text, was text, why text not null, by text, cash numeric, expected numeric);
create index if not exists counter_log_ts on public.counter_log(ts);
alter table public.counter_log enable row level security;
revoke all on public.counter_log from public, anon, authenticated;

create or replace function public._at_work(p_sid text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public._clock_taps('gd', p_sid, to_char(now() at time zone 'Asia/Colombo', 'YYYY-MM-DD'))->-1->>'type' in ('in', 'back', 'brkback'), false) $$;

-- counterOrder() in app.js: the list in Settings, then anyone else with the counter skill
create or replace function public._counter_order() returns table(sid text, n bigint)
language sql stable security definer set search_path = public as $$
  with st as (select o, i from public.docs, jsonb_array_elements(data->'list') with ordinality x(o, i) where path = 'co/gd/cfg/staff'),
  want as (select x.v sid, 0 part, x.i from public.docs, jsonb_array_elements_text(coalesce(data->'counterOrder', '[]')) with ordinality x(v, i) where path = 'co/gd/cfg/settings'
    union all select o->>'id', 1, i from st where (coalesce(o->'skills', '[]') ? 'counter' or o->>'role' = 'counter') and coalesce(o->>'role', '') not in ('accountant', 'owner')),
  one as (select distinct on (w.sid) w.* from want w order by w.sid, w.part, w.i)
  select one.sid, row_number() over (order by one.part, one.i) from one join st on st.o->>'id' = one.sid
  where coalesce((st.o->>'active')::boolean, true) and coalesce(st.o->>'role', '') <> 'accountant' $$;

create or replace function public._counter_now() returns text
language plpgsql stable security definer set search_path = public as $$
declare d jsonb; today text := to_char(now() at time zone 'Asia/Colombo', 'YYYY-MM-DD'); r text;
begin
  if exists (select 1 from docs where path = 'co/gd/live/counter' and data->>'ownerHold' = 'true') then return 'owner'; end if;
  select data into d from docs where path = 'co/gd/live/duty';
  if exists (select 1 from docs where path = 'co/gd/cfg/settings' and data->>'handOver' = 'true')
    and d->>'day' = today and public._at_work(d->>'to') and not exists (select 1 from jsonb_array_elements(public._clock_taps('gd', d->>'to', today)) e
      where e->>'type' in ('lunch', 'brk', 'out') and e->>'ts' > d->>'ts') then return d->>'to'; end if;
  select o.sid into r from public._counter_order() o where public._at_work(o.sid) order by o.n limit 1;
  return r;
end $$;

-- p_to gets the counter; p_to = yourself takes it back. p_cash = cash counted in the drawer (empty: not counted), p_expected = what the app expected.
-- Answer {ok, holder} or {ok:false, error}: login, off (not switched on in Settings), away (not clocked in, or at lunch), person, not yours
create or replace function public.counter_hand(p_to text, p_cash numeric default null, p_expected numeric default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w text := case when auth.uid() is not null then coalesce(public.pin_who(), '') else '' end; lv text := split_part(w, '|', 1); who text := split_part(w, '|', 2);
  p jsonb; h text; d jsonb; at text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if who = 'vasanth' and lv = 'owner' then who := 'owner'; end if;
  if who = '' or lv not in ('owner', 'manager', 'staff') or public._pin_person('gd', who) is null then return '{"ok":false,"error":"login"}'; end if;
  if not exists (select 1 from docs where path = 'co/gd/cfg/settings' and data->>'handOver' = 'true') then return '{"ok":false,"error":"off"}'; end if;
  p := public._pin_person('gd', p_to);
  if p is null or coalesce(p->>'role', '') in ('owner', 'accountant') then return '{"ok":false,"error":"person"}'; end if;
  perform pg_advisory_xact_lock(hashtextextended('counter_duty', 0));      -- two people at the same moment
  if not public._at_work(p_to) then return '{"ok":false,"error":"away"}'; end if;
  h := public._counter_now();
  select data into d from docs where path = 'co/gd/live/duty';
  if not (lv = 'owner' or h = who                                          -- the holder passes it on, the owner always may
    or (p_to = who and h is distinct from 'owner' and (h is null or d->>'by' = who or exists (select 1 from public._counter_order() o where o.sid = who)))) then
    return jsonb_build_object('ok', false, 'error', 'not yours', 'holder', h); end if;
  perform set_config('glo.counter', jsonb_build_object('why', case when p_to = who then 'taken' else 'handed' end, 'by', who, 'cash', p_cash, 'expected', p_expected)::text, true);
  insert into docs(path, coll, ts, updated_at, data) values ('co/gd/live/duty', 'co/gd/live', at, now(),
    jsonb_build_object('to', p_to, 'by', who, 'from', h, 'ts', at, 'day', to_char(now() at time zone 'Asia/Colombo', 'YYYY-MM-DD')))
  on conflict (path) do update set data = excluded.data, ts = excluded.ts, updated_at = excluded.updated_at;
  if h = 'owner' then update docs set data = jsonb_build_object('ownerHold', false, 'ts', at), updated_at = now() where path = 'co/gd/live/counter'; end if;
  perform set_config('glo.counter', '', true);
  return jsonb_build_object('ok', true, 'holder', public._counter_now());
end $$;

-- nobody gives themselves the counter by writing the record
create or replace function public.counter_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('glo.counter', true), '') = '' and coalesce(auth.role(), '') in ('anon', 'authenticated') then
    raise exception 'The counter is handed over with counter_hand()' using errcode = '42501'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists docs_counter_guard on public.docs;
create trigger docs_counter_guard before insert or update on public.docs for each row when (new.path = 'co/gd/live/duty') execute function public.counter_guard();
drop trigger if exists docs_counter_guard_del on public.docs;
create trigger docs_counter_guard_del before delete on public.docs for each row when (old.path = 'co/gd/live/duty') execute function public.counter_guard();

-- one line each time somebody else has the counter. It must never stop a clock-in, so an error here is swallowed.
create or replace function public.counter_note() returns trigger language plpgsql security definer set search_path = public as $$
declare h text; l record; c jsonb := nullif(current_setting('glo.counter', true), '')::jsonb; k text := case when tg_op = 'DELETE' then old.coll else new.coll end;
begin
  begin
    perform pg_advisory_xact_lock(hashtextextended('counter_log', 0));
    h := public._counter_now();
    select * into l from public.counter_log order by id desc limit 1;
    if h is distinct from l.holder or (h is not null and l.ts < date_trunc('day', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo') then
      insert into public.counter_log(holder, was, why, by, cash, expected)
      values (h, l.holder, coalesce(c->>'why', case when k = 'co/gd/live' then 'owner' else 'clock' end), c->>'by', (c->>'cash')::numeric, (c->>'expected')::numeric);
    end if;
  exception when others then null; end;
  return null;
end $$;
drop trigger if exists docs_counter_log on public.docs;
create trigger docs_counter_log after insert or update on public.docs for each row
  when (new.coll in ('co/gd/att', 'co/gd/live')) execute function public.counter_note();
drop trigger if exists docs_counter_log_del on public.docs;
create trigger docs_counter_log_del after delete on public.docs for each row
  when (old.coll in ('co/gd/att', 'co/gd/live')) execute function public.counter_note();

-- a day's lines, oldest first, with who had it when the day began. For everybody at GLO who is signed in with a PIN.
create or replace function public.counter_history(p_day text) returns table(ts timestamptz, holder text, was text, why text, by text, cash numeric, expected numeric)
language sql stable security definer set search_path = public as $$
  select l.ts, l.holder, l.was, l.why, l.by, l.cash, l.expected from public.counter_log l
  where auth.uid() is not null and split_part(coalesce(public.pin_who(), ''), '|', 1) in ('owner', 'manager', 'staff')
    and exists (select 1 where split_part(public.pin_who(), '|', 2) = 'vasanth' or public._pin_person('gd', split_part(public.pin_who(), '|', 2)) is not null)
    and p_day ~ '^\d{4}-\d{2}-\d{2}$' and l.ts >= (p_day || ' 00:00+05:30')::timestamptz and l.ts < (p_day || ' 00:00+05:30')::timestamptz + interval '1 day'
  order by l.id $$;

revoke all on function public._at_work(text), public._counter_order(), public._counter_now(), public.counter_guard(), public.counter_note(),
  public.counter_hand(text, numeric, numeric), public.counter_history(text) from public, anon, authenticated;
grant execute on function public.counter_hand(text, numeric, numeric), public.counter_history(text) to authenticated;
