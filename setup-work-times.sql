-- Work times of the staff's apps, and the notice about them. For the GLO Photo app and AI Studio; the agreement is WORK-TIMES.md.
-- Only this: no Candid Cine Frame job screen, no chat, no place at clock in (those are in setup-ai-studio.sql, which needs this script first).
-- Needs setup-pin.sql, setup-read-limits.sql and setup-staff-apps.sql. Adds tables and functions, changes no table or rule that was there. Safe to run twice.
-- Undo: drop the functions notice_*, work_* and _work_* (setup-ai-studio.sql uses some of them). Keep the tables: notice_accepts holds the staff's consent,
--   work_sessions and work_totals the work times.
-- No name here begins with desk_: that is the CCF AI STUDIO project's login (ai-studio, supabase/desk/setup-desk.sql, its first half is on the live database), and its
--   remove-desk.sql drops every function of that name. This script runs beside it; setup-ai-studio.sql does NOT, it defines some of the same names.

-- ===== The notice =====
create table if not exists public.notice_accepts (
  co text not null, sid text not null, version text not null,          -- version = made from the words, new words = new version
  lang text not null check (lang in ('en', 'ta')), words text not null, -- exactly what the person read
  app text, device text, at timestamptz not null default now(),
  primary key (co, sid, version));
alter table public.notice_accepts enable row level security;
revoke all on public.notice_accepts from anon, authenticated;
grant select on public.notice_accepts to authenticated;
drop policy if exists notice_accepts_owner on public.notice_accepts;
create policy notice_accepts_owner on public.notice_accepts for select to authenticated
  using (split_part((select public.pin_who()), '|', 1) = 'owner');

-- the person signed in with a PIN on this device, by the same rule as staff_clock()
create or replace function public._work_me() returns public.pin_sessions
language sql stable security definer set search_path = public as $$
  select x from public.pin_sessions x join public.staff_pins q on q.co = x.co and q.sid = x.sid
  where auth.uid() is not null and public.my_staff() is null and x.session_id = auth.jwt()->>'session_id'
    and not q.must_change and x.at > now() - interval '18 hours' and public._pin_person(x.co, x.sid) is not null $$;

create or replace function public.notice_mine(p_version text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.pin_sessions := public._work_me();
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  return jsonb_build_object('ok', true, 'accepted',
    exists (select 1 from public.notice_accepts n where n.co = s.co and n.sid = s.sid and n.version = p_version));
end $$;

-- The first acceptance stays as it is: accepting the same words again changes nothing.
create or replace function public.notice_accept(p_version text, p_lang text, p_text text, p_app text default null, p_device text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._work_me();
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if coalesce(p_version, '') !~ '^[a-z0-9]{4,40}$' or coalesce(p_lang, '') not in ('en', 'ta') or length(coalesce(p_text, '')) not between 20 and 8000 then
    return jsonb_build_object('ok', false, 'error', 'notice'); end if;
  insert into public.notice_accepts(co, sid, version, lang, words, app, device)
  values (s.co, s.sid, p_version, p_lang, p_text, left(p_app, 40), left(p_device, 80)) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public._work_me(), public.notice_mine(text), public.notice_accept(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.notice_mine(text), public.notice_accept(text, text, text, text, text) to authenticated;

-- ===== Who, and the owner's settings =====
create table if not exists public.work_cfg (key text primary key, data jsonb not null, by text, at timestamptz not null default now());  -- helpers, shortcuts
create table if not exists public.work_live (                                       -- "currently working on", one row a person
  co text not null, sid text not null, job text, part text, since timestamptz not null, src text,
  app text, seen_at timestamptz, app_src text,                                     -- the app in front, when its computer last said so, and through which of the two apps
  primary key (co, sid));
do $$ declare t text; begin foreach t in array array['work_cfg', 'work_live'] loop
  execute format('alter table public.%I enable row level security', t);
  execute format('revoke all on public.%I from anon, authenticated', t);
  execute format('grant select on public.%I to authenticated', t);
  execute format('drop policy if exists %I on public.%I', t || '_owner', t);
  execute format('create policy %I on public.%I for select to authenticated using (split_part((select public.pin_who()), ''|'', 1) = ''owner'')', t || '_owner', t);
end loop; end $$;

-- 'owner' everything · 'team' Candid Cine Frame's own people · 'helper' GLO people the owner has chosen · 'none'
create or replace function public._work_role(s public.pin_sessions) returns text
language sql stable security definer set search_path = public as $$
  select case when s.co = 'gd' and s.sid = 'owner' then 'owner' when s.co = 'ccf' then 'team'
    when exists (select 1 from public.work_cfg c where c.key = 'helpers' and c.data ? s.sid) then 'helper' else 'none' end $$;

-- the name the jobs use for this person: the owner is 'vasanth' there
create or replace function public._work_actor(s public.pin_sessions) returns text
language sql immutable set search_path = pg_catalog as $$ select case when s.co = 'gd' and s.sid = 'owner' then 'vasanth' else s.sid end $$;
create or replace function public._work_name(a text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select o->>'name' from public.docs d, jsonb_array_elements(d.data->'list') o
    where d.path in ('co/ccf/cfg/team', 'co/gd/cfg/staff') and o->>'id' = a order by d.path limit 1), a) $$;

revoke all on function public._work_role(public.pin_sessions), public._work_actor(public.pin_sessions), public._work_name(text) from public, anon, authenticated;

-- ===== Work times (stage 3) =====
-- One row: one person, on one job, in one work app, in one folder, from when to when. Only work apps from the owner's list.
-- From the Photo app no file or folder names, only how many: they can hold customers' names.
-- Never: keys, pictures of the screen, web pages, or which other app was open. Never used for pay.
create table if not exists public.work_sessions (
  id text primary key, co text not null, sid text not null, job text, part text, app text not null, app_name text not null, folder text,
  files jsonb not null default '{}', saved jsonb not null default '[]', saved_count int not null default 0, file_count int not null default 0,   -- files: name -> active seconds
  start_at timestamptz not null, end_at timestamptz not null, active_s int not null, idle_s int not null, device text, src text, saved_at timestamptz not null default now(),
  check (end_at >= start_at and active_s >= 0 and idle_s >= 0));
create index if not exists work_sessions_job on public.work_sessions (job, start_at desc);
create index if not exists work_sessions_who on public.work_sessions (co, sid, start_at desc);
create index if not exists work_sessions_day on public.work_sessions (start_at desc);
alter table public.work_sessions enable row level security;
revoke all on public.work_sessions from anon, authenticated;
grant select on public.work_sessions to authenticated;
drop policy if exists work_sessions_owner on public.work_sessions;
create policy work_sessions_owner on public.work_sessions for select to authenticated using (split_part((select public.pin_who()), '|', 1) = 'owner');

-- Two apps report here: AI Studio (src 'aistudio') and the GLO Photo app (src 'photoapp', GLO's people and GLO's orders only).
-- A job is a Candid Cine Frame job, or a GLO order (passport photos, prints, frames, albums): 'gd:' and the order's id. GLO's are for GLO's people and the owner.
-- AI Studio's staff login (supabase/desk/setup-desk.sql of the ai-studio repo) may be on this database or not. Its GLO work with no bill yet is 'gd:extra-<number>'.
create or replace function public._work_extra(j text) returns text      -- its title, or null: no such work
language plpgsql stable security definer set search_path = public as $$
declare t text;
begin
  if j !~ '^gd:extra-[0-9]{1,15}$' or to_regclass('public.desk_extra_jobs') is null then return null; end if;
  select 'W-' || x.id || ' · ' || x.title into t from public.desk_extra_jobs x where x.id = substr(j, 10)::bigint;
  return t;
end $$;
create or replace function public._work_may(s public.pin_sessions, j text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when j like 'gd:%' then s.co = 'gd' and (exists (select 1 from public.docs where path = 'co/gd/orders/' || substr(j, 4)) or public._work_extra(j) is not null)
    else public._work_role(s) <> 'none' and exists (select 1 from public.docs where path = 'co/ccf/jobs/' || j) end $$;
create or replace function public._work_label(j text) returns text
language sql stable security definer set search_path = public as $$
  select case when j like 'gd:%' then coalesce((select concat_ws(' · ', data->>'no', nullif(data->>'name', '')) from public.docs where path = 'co/gd/orders/' || substr(j, 4)), public._work_extra(j))
    else (select concat_ws(' · ', data->>'no', coalesce(nullif(data->>'title', ''), data->>'client')) from public.docs where path = 'co/ccf/jobs/' || j) end $$;
create or replace function public._work_part(j text, p text) returns text      -- a GLO order has no parts, only an album is one
language sql stable security definer set search_path = public as $$
  select case when j like 'gd:%' then (select 'album' from public.docs where path = 'co/gd/orders/' || substr(j, 4) and jsonb_typeof(data->'album') = 'object')
    when j is not null and p in ('photo', 'album', 'video') then p end $$;
-- May this app report for this person? p_who ('gd:id') is the person the app means: somebody else may have signed in on this computer since.
-- The Photo app must say it, is for GLO's people without the owner, and names the version of its notice that this person accepted (p_notice).
create or replace function public._work_no(s public.pin_sessions, p_src text, p_who text, p_notice text) returns text
language sql stable security definer set search_path = public as $$
  select case when s.session_id is null then 'login'
    when p_who is distinct from s.co || ':' || s.sid and (p_who is not null or p_src = 'photoapp') then 'person'
    when p_src is distinct from 'photoapp' then null
    when s.co <> 'gd' or public._work_role(s) = 'owner' then 'company'
    when not exists (select 1 from public.notice_accepts n where n.co = s.co and n.sid = s.sid and n.app = 'photoapp' and n.version = p_notice) then 'notice' end $$;
create or replace function public._work_last(s public.pin_sessions) returns text          -- today's last clock tap: in, lunch, back, brk, brkback, out or null
language sql stable security definer set search_path = public as $$
  select public._clock_taps(s.co, s.sid, to_char(now() at time zone 'Asia/Colombo', 'YYYY-MM-DD'))->-1->>'type' $$;
revoke all on function public._work_extra(text), public._work_may(public.pin_sessions, text), public._work_label(text), public._work_part(text, text), public._work_no(public.pin_sessions, text, text, text), public._work_last(public.pin_sessions) from public, anon, authenticated;

-- Saves up to 100 rows for the person of the PIN sign-in. The same row may come again, longer than before or moved to another job.
-- p_now is the Mac's own clock at this moment: a Mac whose clock is wrong is put right. Answers with the ids it could not take.
-- _work_save is the part both doors use: work_save here (PIN sign-in), and work_desk_save of AI Studio's staff login (ai-studio, supabase/desk/setup-work.sql).
create or replace function public._work_save(s public.pin_sessions, p_list jsonb, p_now timestamptz, p_live text, p_device text, p_src text, p_who text, p_notice text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare x jsonb; off interval; a timestamptz; b timestamptz; act int; idl int; bad jsonb := '[]'; j text; n int; no text := public._work_no(s, p_src, p_who, p_notice);
  photo boolean := p_src is not distinct from 'photoapp'; v_last text;
begin
  if no is not null then return jsonb_build_object('ok', false, 'error', no); end if;
  if jsonb_typeof(p_list) is distinct from 'array' or jsonb_array_length(p_list) > 100 or length(p_list::text) > 2000000 then return jsonb_build_object('ok', false, 'error', 'details'); end if;
  off := now() - coalesce(p_now, now());
  if off between interval '-1 minute' and interval '1 minute' then off := interval '0'; end if;
  for x in select value from jsonb_array_elements(p_list) loop
    begin
      a := (x->>'start')::timestamptz + off; b := (x->>'end')::timestamptz + off; act := (x->>'active')::int; idl := (x->>'idle')::int;
      if coalesce(x->>'id', '') !~ '^[a-z0-9]{10,40}$' or a is null or b is null or b < a or b > now() + interval '2 minutes' or a < now() - interval '60 days' or b - a > interval '20 hours'
        or act is null or idl is null or act < 0 or idl < 0 or act + idl > extract(epoch from b - a) + 30 or length(coalesce(x->>'app', '')) not between 1 and 200
        or jsonb_typeof(coalesce(x->'files', '{}')) <> 'object' or jsonb_typeof(coalesce(x->'saved', '[]')) <> 'array' then raise exception 'bad row'; end if;
      j := x->>'job';
      if j is not null and (not public._work_may(s, j) or (p_src = 'photoapp' and j not like 'gd:%')) then j := null; end if;
      insert into public.work_sessions as w (id, co, sid, job, part, app, app_name, folder, files, saved, saved_count, file_count, start_at, end_at, active_s, idle_s, device, src)
        values (x->>'id', s.co, s.sid, j, public._work_part(j, x->>'part'), x->>'app', left(coalesce(x->>'name', x->>'app'), 80), case when not photo then left(x->>'folder', 1000) end,
          case when photo then '{}' else coalesce(x->'files', '{}') end, case when photo then '[]' else coalesce(x->'saved', '[]') end, greatest(coalesce((x->>'savedCount')::int, 0), 0),
          greatest(coalesce((x->>'fileCount')::int, (select count(*)::int from jsonb_object_keys(coalesce(x->'files', '{}')))), 0), a, b, act, idl, left(p_device, 80), left(p_src, 40))
        on conflict (id) do update set job = excluded.job, part = excluded.part, folder = excluded.folder, files = excluded.files, saved = excluded.saved, saved_count = excluded.saved_count, file_count = excluded.file_count,
          end_at = excluded.end_at, active_s = excluded.active_s, idle_s = excluded.idle_s, saved_at = now()
          where w.co = s.co and w.sid = s.sid and excluded.end_at >= w.end_at - interval '2 minutes';
      get diagnostics n = row_count;
      if n = 0 and not exists (select 1 from public.work_sessions where id = x->>'id' and co = s.co and sid = s.sid) then raise exception 'bad row'; end if;
    exception when others then bad := bad || jsonb_build_array(x->'id'); end;
  end loop;
  v_last := public._work_last(s);
  if photo and v_last in ('lunch', 'brk', 'out') then p_live := null; end if;
  -- "currently working on": the app in front, or nothing while no work app is. With both apps open, one that sees nothing does not wipe what the other sees.
  insert into public.work_live as w (co, sid, since, src, app, seen_at, app_src) values (s.co, s.sid, now(), p_src, left(p_live, 80), now(), p_src)
    on conflict (co, sid) do update set app = excluded.app, seen_at = excluded.seen_at, app_src = excluded.app_src
      where excluded.app is not null or w.app is null or w.app_src is not distinct from excluded.app_src or w.seen_at is null or w.seen_at < now() - interval '3 minutes';
  perform public._work_clean();
  return jsonb_build_object('ok', true, 'bad', bad, 'last', v_last);
end $$;
create or replace function public.work_save(p_list jsonb, p_now timestamptz, p_live text default null, p_device text default null, p_src text default null, p_who text default null, p_notice text default null) returns jsonb
language sql security definer set search_path = public as $$ select public._work_save(public._work_me(), p_list, p_now, p_live, p_device, p_src, p_who, p_notice) $$;

-- The GLO order this person works on from now (an order's id), or null: on none any more. For the Photo app; AI Studio's jobs go through desk_act.
-- A late one (written without internet) never takes the place of a newer one, and null only ends what the Photo app itself began.
create or replace function public.work_on(p_order text, p_at timestamptz default null, p_who text default null, p_notice text default null, p_src text default 'photoapp') returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._work_me(); j text := 'gd:' || p_order; no text := public._work_no(s, p_src, p_who, p_notice); t timestamptz := least(coalesce(p_at, now()), now());
begin
  if p_src is distinct from 'photoapp' then return jsonb_build_object('ok', false, 'error', 'details'); end if;
  if no is not null then return jsonb_build_object('ok', false, 'error', no); end if;
  if t > now() - interval '3 minutes' then t := now(); end if;                    -- on time: the server's clock
  if p_order is null then
    update public.work_live set job = null, part = null, since = t where co = s.co and sid = s.sid and src = p_src and job is not null and since <= t;
    return jsonb_build_object('ok', true, 'done', found, 'last', public._work_last(s));
  end if;
  if not public._work_may(s, j) then return jsonb_build_object('ok', false, 'error', 'job'); end if;
  insert into public.work_live as w (co, sid, job, part, since, src) values (s.co, s.sid, j, public._work_part(j, null), t, p_src)
    on conflict (co, sid) do update set job = excluded.job, part = excluded.part, src = excluded.src, since = excluded.since
      where w.since <= excluded.since and w.job is distinct from excluded.job;
  return jsonb_build_object('ok', true, 'done', found, 'label', public._work_label(j), 'last', public._work_last(s));
end $$;

-- Both apps may be open on one Mac and both see Photoshop in front. Both rows are kept; the seconds AI Studio has too are not counted twice.
create or replace function public._work_twice(w public.work_sessions) returns int
language sql stable security definer set search_path = public as $$
  select case when w.src is distinct from 'photoapp' then 0 else coalesce((select sum(extract(epoch from least(a.end_at, w.end_at) - greatest(a.start_at, w.start_at)))::int
    from public.work_sessions a where a.co = w.co and a.sid = w.sid and lower(a.app) = lower(w.app) and a.src is distinct from 'photoapp' and a.start_at < w.end_at and a.end_at > w.start_at), 0) end $$;

-- One day of one's own. The owner may ask for anybody's ('ccf:id').
create or replace function public._work_day(s public.pin_sessions, p_day date, p_who text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d date := coalesce(p_day, (now() at time zone 'Asia/Colombo')::date); c text := s.co; i text := s.sid;
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if p_who is not null and p_who <> s.co || ':' || s.sid then
    if public._work_role(s) <> 'owner' then return jsonb_build_object('ok', false, 'error', 'no'); end if;
    c := split_part(p_who, ':', 1); i := split_part(p_who, ':', 2);
  end if;
  return jsonb_build_object('ok', true, 'day', d, 'rows', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'job', w.job, 'label', public._work_label(w.job),
      'part', w.part, 'app', w.app, 'name', w.app_name, 'folder', w.folder, 'files', w.files, 'saved', w.saved, 'savedCount', w.saved_count, 'fileCount', w.file_count, 'start', w.start_at, 'end', w.end_at, 'active', greatest(w.active_s - public._work_twice(w), 0), 'idle', case when public._work_twice(w) > 0 then 0 else w.idle_s end, 'src', w.src) order by w.start_at), '[]')
    from public.work_sessions w where w.co = c and w.sid = i and w.start_at >= d::timestamp at time zone 'Asia/Colombo' and w.start_at < (d + 1)::timestamp at time zone 'Asia/Colombo'));
end $$;
create or replace function public.work_day(p_day date default null, p_who text default null) returns jsonb
language sql stable security definer set search_path = public as $$ select public._work_day(public._work_me(), p_day, p_who) $$;
revoke all on function public._work_twice(public.work_sessions), public._work_save(public.pin_sessions, jsonb, timestamptz, text, text, text, text, text), public._work_day(public.pin_sessions, date, text), public.work_on(text, timestamptz, text, text, text), public.work_save(jsonb, timestamptz, text, text, text, text, text), public.work_day(date, text) from public, anon, authenticated;
grant execute on function public.work_on(text, timestamptz, text, text, text), public.work_save(jsonb, timestamptz, text, text, text, text, text), public.work_day(date, text) to authenticated;

-- How long the details are kept: one setting, OFF until the owner sets it (work_keep). After that many whole months a row becomes a total per person, month
-- and job (no app, computer, file or time of day), and the row is deleted. Nothing is deleted while it is off.
create table if not exists public.work_totals (
  co text not null, sid text not null, month date not null, job text not null default '', active_s bigint not null, idle_s bigint not null, primary key (co, sid, month, job));
alter table public.work_totals enable row level security;
revoke all on public.work_totals from anon, authenticated;
grant select on public.work_totals to authenticated;
drop policy if exists work_totals_owner on public.work_totals;
create policy work_totals_owner on public.work_totals for select to authenticated using (split_part((select public.pin_who()), '|', 1) = 'owner');
-- p_months 3 to 60, null = off. A row can come 60 days late, so never under 3.
create or replace function public.work_keep(p_months int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._work_me();
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if public._work_role(s) <> 'owner' then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  if p_months not between 3 and 60 then return jsonb_build_object('ok', false, 'error', 'details'); end if;
  insert into public.work_cfg(key, data, by) values ('keep', jsonb_build_object('months', p_months), 'vasanth') on conflict (key) do update set data = excluded.data, by = excluded.by, at = now();
  return jsonb_build_object('ok', true, 'months', p_months);
end $$;
-- Called by work_save; does its work once a day.
create or replace function public._work_clean() returns void
language plpgsql security definer set search_path = public as $$
declare m int; d date := (now() at time zone 'Asia/Colombo')::date; cut timestamptz;
begin
  select (data->>'months')::int into m from public.work_cfg where key = 'keep' and coalesce(data->>'done', '') <> d::text for update skip locked;
  if m is null then return; end if;
  cut := (date_trunc('month', d::timestamp) - make_interval(months => m)) at time zone 'Asia/Colombo';
  with old as (select w.id, w.co, w.sid, date_trunc('month', w.start_at at time zone 'Asia/Colombo')::date mon, coalesce(w.job, '') job, public._work_twice(w) twice, w.active_s, w.idle_s
      from public.work_sessions w where w.start_at < cut),
    gone as (delete from public.work_sessions w using old where w.id = old.id)
  insert into public.work_totals as t (co, sid, month, job, active_s, idle_s)
    select co, sid, mon, job, sum(greatest(active_s - twice, 0)), sum(case when twice > 0 then 0 else idle_s end) from old group by 1, 2, 3, 4
    on conflict (co, sid, month, job) do update set active_s = t.active_s + excluded.active_s, idle_s = t.idle_s + excluded.idle_s;
  update public.work_cfg set data = data || jsonb_build_object('done', d) where key = 'keep';
end $$;
revoke all on function public.work_keep(int), public._work_clean() from public, anon, authenticated;
grant execute on function public.work_keep(int) to authenticated;

-- ===== The owner's live view =====
-- Where people clocked in comes from AI Studio (clock_places in setup-ai-studio.sql); without that script there are none.
create or replace function public._work_places(d0 timestamptz) returns table (co text, sid text, places jsonb)
language plpgsql stable security definer set search_path = public as $$
begin
  if to_regclass('public.clock_places') is null then return; end if;
  return query select p.co, p.sid, jsonb_agg(jsonb_build_object('type', p.type, 'at', p.at, 'lat', p.lat, 'lon', p.lon, 'acc', p.acc, 'device', p.device) order by p.at) from public.clock_places p where p.at >= d0 group by p.co, p.sid;
end $$;

-- The job in hand comes from AI Studio's staff login too, where that is on this database (desk_live). The owner stands there once for each company.
create or replace function public._work_desk_live(d0 timestamptz) returns table (co text, sid text, job text, part text, since timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if to_regclass('public.desk_live') is null then return; end if;
  return query select distinct on (c, l.sid) case when l.sid = 'owner' then 'gd' else l.co end c, l.sid,
      case when l.state = 'here' then case when l.co = 'gd' then 'gd:' || l.job else l.job end end, case when l.state = 'here' then l.part end, coalesce(l.since, l.updated_at)
    from public.desk_live l where l.updated_at >= d0 order by c, l.sid, l.updated_at desc;
end $$;

-- Who works on what at this moment, their minutes today, and where they clocked in. Only for the owner.
create or replace function public.work_now() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d0 timestamptz := (now() at time zone 'Asia/Colombo')::date::timestamp at time zone 'Asia/Colombo';
begin
  if split_part(public.pin_who(), '|', 1) <> 'owner' then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  return jsonb_build_object('ok', true, 'people', (select coalesce(jsonb_agg(jsonb_build_object('who', x.co || ':' || x.sid, 'name', public._work_name(x.sid), 'co', x.co,
      'job', i.job, 'src', i.src, 'label', public._work_label(i.job), 'part', i.part, 'since', i.since,
      'app', case when l.seen_at > now() - interval '3 minutes' then l.app end, 'seen', l.seen_at,
      'jobs', (select coalesce(jsonb_agg(jsonb_build_object('job', g.job, 'label', public._work_label(g.job), 'active', g.a, 'idle', g.i) order by g.a desc), '[]')
        from (select w.job, sum(greatest(w.active_s - public._work_twice(w), 0)) a, sum(case when public._work_twice(w) > 0 then 0 else w.idle_s end) i from public.work_sessions w where w.co = x.co and w.sid = x.sid and w.start_at >= d0 group by w.job) g),
      'places', coalesce(q.places, '[]')) order by l.seen_at desc nulls last), '[]')
    from (select co, sid from public.work_live where seen_at >= d0 or since >= d0 union select co, sid from public.work_sessions where start_at >= d0 union select z.co, z.sid from public._work_places(d0) z union select z.co, z.sid from public._work_desk_live(d0) z) x left join public.work_live l on l.co = x.co and l.sid = x.sid
      -- whichever of the two was begun last; a job beats no job
      left join lateral (select * from (select l.job, l.part, l.since, l.src union all select y.job, y.part, y.since, 'aistudio' from public._work_desk_live(d0) y where y.co = x.co and y.sid = x.sid) both_of
        order by both_of.job is not null desc, both_of.since desc nulls last limit 1) i on true left join public._work_places(d0) q on q.co = x.co and q.sid = x.sid));
end $$;
revoke all on function public._work_places(timestamptz), public._work_desk_live(timestamptz), public.work_now() from public, anon, authenticated;
grant execute on function public.work_now() to authenticated;
