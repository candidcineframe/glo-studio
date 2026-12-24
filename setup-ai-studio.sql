-- AI Studio on the staff's Macs: the notice about what is recorded, the job screen and the work times.
-- Needs setup-pin.sql, setup-read-limits.sql, setup-rec-lock.sql and setup-staff-apps.sql. Adds tables and functions, changes no table or rule
-- that was there. Safe to run twice.
-- Undo: drop the functions notice_*, desk_*, _desk_*, work_*, _work_*, clock_place, chat_* and _chat_*. Keep the tables: notice_accepts holds the staff's consent, desk_moves who did what,
--   work_sessions the work times, clock_places where people clocked in.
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
create or replace function public._desk_me() returns public.pin_sessions
language sql stable security definer set search_path = public as $$
  select x from public.pin_sessions x join public.staff_pins q on q.co = x.co and q.sid = x.sid
  where auth.uid() is not null and public.my_staff() is null and x.session_id = auth.jwt()->>'session_id'
    and not q.must_change and x.at > now() - interval '18 hours' and public._pin_person(x.co, x.sid) is not null $$;

create or replace function public.notice_mine(p_version text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me();
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  return jsonb_build_object('ok', true, 'accepted',
    exists (select 1 from public.notice_accepts n where n.co = s.co and n.sid = s.sid and n.version = p_version));
end $$;

-- The first acceptance stays as it is: accepting the same words again changes nothing.
create or replace function public.notice_accept(p_version text, p_lang text, p_text text, p_app text default null, p_device text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me();
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if coalesce(p_version, '') !~ '^[a-z0-9]{4,40}$' or coalesce(p_lang, '') not in ('en', 'ta') or length(coalesce(p_text, '')) not between 20 and 8000 then
    return jsonb_build_object('ok', false, 'error', 'notice'); end if;
  insert into public.notice_accepts(co, sid, version, lang, words, app, device)
  values (s.co, s.sid, p_version, p_lang, p_text, left(p_app, 40), left(p_device, 80)) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public._desk_me(), public.notice_mine(text), public.notice_accept(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.notice_mine(text), public.notice_accept(text, text, text, text, text) to authenticated;

-- ===== The company of a computer =====
-- Set on the sign-in screen, by the owner or a manager (accounts) with their own PIN. Signs nobody in. Every change is a line in the activity log.
create or replace function public.desk_company(p_to text, p_from text, p_co text, p_sid text, p_pin text, p_device text default null, p_src text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v text; q public.staff_pins;
begin
  if auth.uid() is null or public.my_staff() is not null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if coalesce(p_to, '') not in ('gd', 'ccf') or coalesce(p_from, 'gd') not in ('gd', 'ccf') then return jsonb_build_object('ok', false, 'error', 'company'); end if;
  select * into q from public.staff_pins where co = p_co and sid = p_sid;
  if coalesce(q.level, '') not in ('owner', 'manager') then return jsonb_build_object('ok', false, 'error', 'supervisor'); end if;
  v := public._pin_try(p_co, p_sid, p_pin);
  if v <> 'ok' then return jsonb_build_object('ok', false, 'error', v); end if;
  if q.must_change then return jsonb_build_object('ok', false, 'error', 'change'); end if;
  if p_from is distinct from p_to then
    insert into public.activity_log(ts, co, who, device, action, detail)
    values (now(), p_to, coalesce(public._pin_person(p_co, p_sid)->>'name', p_sid), left(p_device, 80), 'changed company', left(coalesce(p_src, 'app'), 40) || ' · '
      || case p_from when 'gd' then 'GLO DIGITAL' when 'ccf' then 'Candid Cine Frame' else 'not set' end || ' → ' || case p_to when 'gd' then 'GLO DIGITAL' else 'Candid Cine Frame' end);
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.desk_company(text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.desk_company(text, text, text, text, text, text, text) to authenticated;

-- ===== The job screen (stage 2) =====
-- The app gets job number, names, dates, links and folders. Never a price, a payment, a phone number, an email or a note.
create table if not exists public.desk_cfg (key text primary key, data jsonb not null, by text, at timestamptz not null default now());  -- helpers, shortcuts
-- every tap on a job: who, what, when, and what it changed, so that it can be undone. p_id makes a repeat send harmless.
create table if not exists public.desk_moves (
  id text primary key, co text not null, sid text not null, job text not null, part text, act text not null, step text,
  at timestamptz not null, saved_at timestamptz not null default now(), src text, undone_at timestamptz);
create index if not exists desk_moves_job on public.desk_moves (job, at desc);
create index if not exists desk_moves_who on public.desk_moves (co, sid, at desc);
create table if not exists public.work_live (                                       -- "currently working on", one row a person
  co text not null, sid text not null, job text, part text, since timestamptz not null, src text, primary key (co, sid));
create table if not exists public.job_folders (                                     -- where a job lies on each Mac
  job text not null, device text not null, path text not null, by text, at timestamptz not null default now(), primary key (job, device));
do $$ declare t text; begin foreach t in array array['desk_cfg', 'desk_moves', 'work_live', 'job_folders'] loop
  execute format('alter table public.%I enable row level security', t);
  execute format('revoke all on public.%I from anon, authenticated', t);
  execute format('grant select on public.%I to authenticated', t);
  execute format('drop policy if exists %I on public.%I', t || '_owner', t);
  execute format('create policy %I on public.%I for select to authenticated using (split_part((select public.pin_who()), ''|'', 1) = ''owner'')', t || '_owner', t);
end loop; end $$;

-- 'owner' everything · 'team' Candid Cine Frame's own people · 'helper' GLO people the owner has chosen · 'none'
create or replace function public._desk_role(s public.pin_sessions) returns text
language sql stable security definer set search_path = public as $$
  select case when s.co = 'gd' and s.sid = 'owner' then 'owner' when s.co = 'ccf' then 'team'
    when exists (select 1 from public.desk_cfg c where c.key = 'helpers' and c.data ? s.sid) then 'helper' else 'none' end $$;

-- the name the jobs use for this person: the owner is 'vasanth' there
create or replace function public._desk_actor(s public.pin_sessions) returns text
language sql immutable set search_path = pg_catalog as $$ select case when s.co = 'gd' and s.sid = 'owner' then 'vasanth' else s.sid end $$;
create or replace function public._desk_name(a text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select o->>'name' from public.docs d, jsonb_array_elements(d.data->'list') o
    where d.path in ('co/ccf/cfg/team', 'co/gd/cfg/staff') and o->>'id' = a order by d.path limit 1), a) $$;

-- the step of the Management app's workflow that a tap ticks
create or replace function public._desk_step(p_part text, p_act text) returns text
language sql immutable set search_path = pg_catalog as $$
  select case p_part || '.' || p_act when 'photo.approval' then 'notified' when 'photo.done' then 'edited'
    when 'album.approval' then 'preview' when 'album.printing' then 'printing' when 'album.done' then 'design'
    when 'video.approval' then 'vpreview' when 'video.done' then 'vfinal' end $$;
create or replace function public._desk_parts(d jsonb) returns text[]
language sql immutable set search_path = pg_catalog as $$
  select array_remove(array[case when coalesce(d->>'kind', '') <> 'out' and coalesce(d->>'photo', 'true') <> 'false' then 'photo' end,
    case when d->>'kind' = 'out' or d->>'album' = 'true' then 'album' end,
    case when coalesce(d->>'kind', '') <> 'out' and d->>'video' = 'true' then 'video' end], null) $$;

create or replace function public._desk_job(p_id text, d jsonb) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', p_id, 'no', d->'no', 'title', coalesce(d->>'title', ''), 'customer', coalesce(d->>'client', ''),
    'kind', coalesce(d->>'kind', 'event'), 'status', coalesce(d->>'status', 'active'),
    'date', (select min(e->>'date') from jsonb_array_elements(case when jsonb_typeof(d->'events') = 'array' then d->'events' else '[]' end) e where e->>'date' ~ '^\d{4}-\d\d-\d\d$'),
    'parts', (select coalesce(jsonb_agg(jsonb_build_object('part', p, 'who', nullif(d->'team'->>p, ''), 'name', public._desk_name(nullif(d->'team'->>p, '')),
        'due', nullif(case p when 'video' then d->>'vpromise' when 'album' then d->>'apromise' end, ''),
        'closed', coalesce(d->'steps', '{}') ? case p when 'photo' then 'pdeliver' when 'album' then 'albumDone' else 'vdelivered' end,
        'ticks', (select coalesce(jsonb_object_agg(a, jsonb_build_object('at', d->'steps'->public._desk_step(p, a)->>'ts', 'by', public._desk_name(d->'steps'->public._desk_step(p, a)->>'by'))), '{}')
          from unnest(array['approval', 'printing', 'done']) a where coalesce(d->'steps', '{}') ? public._desk_step(p, a))) order by n), '[]')
      from unnest(public._desk_parts(d)) with ordinality x(p, n)),
    'links', (select coalesce(jsonb_agg(jsonb_build_object('name', l.k, 'url', l.u) order by l.k), '[]') from (
        select s.key k, s.value->>'link' u from jsonb_each(case when jsonb_typeof(d->'steps') = 'object' then d->'steps' else '{}' end) s
        union all select 'video', d->>'videoLink'
        union all select 'drive', v->>'url' from jsonb_array_elements(case when jsonb_typeof(d->'drives') = 'array' then d->'drives' else '[]' end) v) l where l.u ~ '^https://'),
    'drives', (select coalesce(jsonb_agg(jsonb_build_object('drive', coalesce((select c.data->>'name' from public.docs c where c.path = 'co/ccf/drives/' || (v->>'drive') limit 1), v->>'drive'), 'folder', coalesce(v->>'folder', '')) order by n), '[]')
        from jsonb_array_elements(case when jsonb_typeof(d->'drives') = 'array' then d->'drives' else '[]' end) with ordinality y(v, n)),
    'folders', (select coalesce(jsonb_agg(jsonb_build_object('device', f.device, 'path', f.path) order by f.at desc), '[]') from public.job_folders f where f.job = p_id),
    'live', (select coalesce(jsonb_agg(jsonb_build_object('who', w.co || ':' || w.sid, 'name', public._desk_name(case when w.co = 'gd' and w.sid = 'owner' then 'vasanth' else w.sid end), 'part', w.part) order by w.since), '[]')
        from public.work_live w where w.job = p_id and w.since > now() - interval '18 hours')) $$;

-- Everything for the job screen. p_find null: the active jobs. With words: also older ones, by number, title or customer.
-- A helper gets the jobs they work on; any other job only by its exact number.
create or replace function public.desk_home(p_find text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); r text; me text; f text := lower(btrim(coalesce(p_find, ''))); jobs jsonb;
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  r := public._desk_role(s); me := public._desk_actor(s);
  if r <> 'none' then
    select coalesce(jsonb_agg(public._desk_job(x.id, x.data) order by x.no desc nulls last), '[]') into jobs from (
      select split_part(path, '/', 4) id, data, case when data->>'no' ~ '^\d{1,9}$' then (data->>'no')::int end no from public.docs j
      where coll = 'co/ccf/jobs' and coalesce(data->>'status', '') <> 'cancelled'
        and case when f = '' then data->>'status' = 'active' when r = 'helper' then data->>'no' = f
          else data->>'no' = f or position(f in lower(concat_ws(' ', data->>'title', data->>'client'))) > 0 end
        and (r <> 'helper' or f <> '' or me in (data->'team'->>'photo', data->'team'->>'album', data->'team'->>'video')
          or exists (select 1 from public.desk_moves m where m.job = split_part(j.path, '/', 4) and m.co = s.co and m.sid = s.sid and m.undone_at is null and m.at > now() - interval '30 days'))
      order by 3 desc nulls last limit case when f = '' then 400 else 40 end) x;
  end if;
  return jsonb_build_object('ok', true, 'role', r, 'me', me, 'jobs', coalesce(jobs, '[]'),
    'working', (select jsonb_build_object('job', w.job, 'part', w.part, 'since', w.since) from public.work_live w where w.co = s.co and w.sid = s.sid and w.job is not null and w.job not like 'gd:%' and w.since > now() - interval '18 hours'),
    'recent', (select coalesce(jsonb_agg(distinct m.job), '[]') from public.desk_moves m where m.co = s.co and m.sid = s.sid and m.undone_at is null and m.at > now() - interval '30 days'),
    'shortcuts', (select data from public.desk_cfg where key = 'shortcuts'),
    'settings', (select data from public.desk_cfg where key = 'settings'));
end $$;

-- One tap on a job: work (from now on my time is on it), approval, printing, done; stop = on no job any more. Answers with the job as it is afterwards.
-- 'done' in the answer is true when this call changed something. Errors: login, id, no (not allowed), job, part, act, bill.
create or replace function public.desk_act(p_id text, p_job text, p_part text, p_act text, p_level text default null, p_at timestamptz default null, p_src text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); r text; me text; d jsonb; k text; st jsonb; t timestamptz := least(coalesce(p_at, now()), now()); ts text;
  rates jsonb; ref text := 'co/ccf/jobs/' || coalesce(p_job, ''); did boolean := false;
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if coalesce(p_id, '') !~ '^[a-z0-9]{10,40}$' then return jsonb_build_object('ok', false, 'error', 'id'); end if;
  r := public._desk_role(s); me := public._desk_actor(s);
  if r = 'none' then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  if p_act = 'stop' then                                                         -- gone home, or somebody else sits down
    update public.work_live set job = null, part = null, since = t, src = p_src, app = null, seen_at = null where co = s.co and sid = s.sid and since <= t and not (src is not distinct from 'photoapp' and job is not null);   -- an order taken in the Photo app stays
    return jsonb_build_object('ok', true, 'done', found);
  end if;
  select data into d from public.docs where path = ref and coll = 'co/ccf/jobs' for update;
  if d is null or d->>'status' = 'cancelled' then return jsonb_build_object('ok', false, 'error', 'job'); end if;
  if exists (select 1 from public.desk_moves where id = p_id) then return jsonb_build_object('ok', true, 'done', false, 'job', public._desk_job(p_job, d)); end if;
  if not coalesce(p_part = any(public._desk_parts(d)), false) then return jsonb_build_object('ok', false, 'error', 'part'); end if;
  if t > now() - interval '3 minutes' then t := now(); end if;                    -- on time: the server's clock
  ts := to_char(t at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  if p_act = 'work' then
    insert into public.work_live as w (co, sid, job, part, since, src) values (s.co, s.sid, p_job, p_part, t, p_src)
      on conflict (co, sid) do update set job = excluded.job, part = excluded.part, since = excluded.since, src = excluded.src where w.since <= excluded.since;
    -- Nobody has it yet: the same as "Take this job" in the Management app. A job of somebody else stays theirs.
    if r = 'team' and coalesce(d->'team'->>p_part, '') = '' and d->>'status' = 'active' then
      d := d || jsonb_build_object('team', coalesce(d->'team', '{}') || jsonb_build_object(p_part, me),
        'log', coalesce(d->'log', '[]') || jsonb_build_array(jsonb_build_object('ts', ts, 'by', me, 's', 'took-' || p_part)));
      update public.docs set data = d, updated_at = clock_timestamp() where path = ref;
      k := 'took';
    end if;
    did := true;
  else
    k := public._desk_step(p_part, p_act);
    if k is null then return jsonb_build_object('ok', false, 'error', 'act'); end if;
    if not (coalesce(d->'steps', '{}') ? k) then
      -- the Management app's own rule: no printing before the bill is final
      if k = 'printing' and not exists (select 1 from public.docs where path = 'co/ccf/money/' || p_job and data->>'final' = 'true') then
        return jsonb_build_object('ok', false, 'error', 'bill', 'job', public._desk_job(p_job, d)); end if;
      st := jsonb_build_object('ts', ts, 'by', me, 'src', coalesce(p_src, 'app'), 'ref_id', p_id);
      if k = 'edited' then
        -- filled in as the Management app's form does it. No pay for GLO helpers: that is the owner's to decide.
        select coalesce(data->'rates', '{}') into rates from public.docs where path = 'co/ccf/cfg/settings';
        st := st || jsonb_build_object('level', case when p_level = 'Gold' then 'Gold' else 'Silver' end);
        if r <> 'helper' then st := st || jsonb_build_object('amt', case when p_level = 'Gold' then coalesce((rates->>'editGold')::numeric, 10000) else coalesce((rates->>'editSilver')::numeric, 5000) end); end if;
      elsif k = 'design' and coalesce(d->>'albumSheets', '') ~ '^\d+$' then st := st || jsonb_build_object('sheets', (d->>'albumSheets')::int);
      end if;
      -- Details are still to be filled in there (sheets, the printer's number): shown as "to confirm".
      if k = 'printing' or (k = 'design' and not st ? 'sheets') then st := st || '{"chk":true,"note":"Tapped in AI Studio, please fill in the details"}'; end if;
      d := d || jsonb_build_object('steps', coalesce(d->'steps', '{}') || jsonb_build_object(k, st),
        'log', coalesce(d->'log', '[]') || jsonb_build_array(jsonb_build_object('ts', ts, 'by', me, 's', k)));
      update public.docs set data = d, updated_at = clock_timestamp() where path = ref;
      did := true;
    end if;
  end if;
  if did then insert into public.desk_moves(id, co, sid, job, part, act, step, at, src) values (p_id, s.co, s.sid, p_job, p_part, p_act, k, t, p_src); end if;
  return jsonb_build_object('ok', true, 'done', did, 'job', public._desk_job(p_job, d));
end $$;

-- Takes back one's own tap, as long as nobody has changed that step since.
create or replace function public.desk_undo(p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); m public.desk_moves; d jsonb; st jsonb;
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  select * into m from public.desk_moves where id = p_id and co = s.co and sid = s.sid;
  if m.id is null or m.act = 'work' then return jsonb_build_object('ok', false, 'error', 'undo'); end if;
  select data into d from public.docs where path = 'co/ccf/jobs/' || m.job for update;
  if m.undone_at is null then
    st := d->'steps'->m.step;
    if d is null or st->>'ref_id' is distinct from p_id or st ? 'cby' or st ? 'link' then return jsonb_build_object('ok', false, 'error', 'undo'); end if;
    d := d || jsonb_build_object('steps', (d->'steps') - m.step, 'log', coalesce(d->'log', '[]') || jsonb_build_array(jsonb_build_object(
      'ts', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'by', public._desk_actor(s), 's', 'undid-' || m.step)));
    update public.docs set data = d, updated_at = clock_timestamp() where path = 'co/ccf/jobs/' || m.job;
    update public.desk_moves set undone_at = now() where id = p_id;
  end if;
  return jsonb_build_object('ok', true, 'job', public._desk_job(m.job, d));
end $$;

-- A new job, as in the Management app: the team makes album-only jobs, the owner events too. Its number is the next one there.
create or replace function public.desk_new_job(p_id text, p_title text, p_customer text default '', p_kind text default 'out', p_date text default null, p_src text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); r text; me text; d jsonb; n int; ts text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if coalesce(p_id, '') !~ '^[a-z0-9]{10,40}$' then return jsonb_build_object('ok', false, 'error', 'id'); end if;
  r := public._desk_role(s); me := public._desk_actor(s);
  if not (r = 'owner' or (r = 'team' and p_kind = 'out')) then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  if p_kind not in ('out', 'event') or length(btrim(coalesce(p_title, ''))) not between 2 and 120 or length(coalesce(p_customer, '')) > 120
    or (p_kind = 'event' and coalesce(p_date, '') !~ '^\d{4}-\d\d-\d\d$') then return jsonb_build_object('ok', false, 'error', 'details'); end if;
  perform pg_advisory_xact_lock(hashtextextended('desk_new_job', 0));
  select data into d from public.docs where path = 'co/ccf/jobs/' || p_id;
  if d is null then
    select greatest(coalesce(max(case when data->>'no' ~ '^\d{1,9}$' then (data->>'no')::int end), 0),
      coalesce((select case when data->>'jobFloor' ~ '^\d{1,9}$' then (data->>'jobFloor')::int end from public.docs where path = 'co/ccf/cfg/settings'), 0)) + 1
      into n from public.docs where coll = 'co/ccf/jobs';
    d := jsonb_build_object('no', n, 'kind', p_kind, 'title', btrim(p_title), 'client', btrim(coalesce(p_customer, '')), 'phone', '', 'email', '', 'notes', '',
      'photo', true, 'video', false, 'album', true, 'albumSheets', null, 'clientOf', 'ccf', 'status', 'active', 'team', '{}'::jsonb, 'steps', '{}'::jsonb,
      'events', case when p_kind = 'event' then jsonb_build_array(jsonb_build_object('id', left(p_id, 8), 'date', p_date, 'name', '', 'venue', '', 'time', '', 'crew', '[]'::jsonb)) else '[]'::jsonb end,
      'ts', ts, 'by', me, 'src', coalesce(p_src, 'app'));
    insert into public.docs(path, coll, data, ts, updated_at) values ('co/ccf/jobs/' || p_id, 'co/ccf/jobs', d, ts, clock_timestamp());
    insert into public.desk_moves(id, co, sid, job, act, at, src) values (p_id, s.co, s.sid, p_id, 'new', now(), p_src);
  end if;
  return jsonb_build_object('ok', true, 'job', public._desk_job(p_id, d));
end $$;

create or replace function public.desk_folder(p_job text, p_device text, p_path text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me();
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if public._desk_role(s) = 'none' then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  if not exists (select 1 from public.docs where path = 'co/ccf/jobs/' || p_job) then return jsonb_build_object('ok', false, 'error', 'job'); end if;
  if coalesce(p_path, '') !~ '^(/|[A-Za-z]:\\|\\\\)' or length(p_path) > 1000 or length(coalesce(p_device, '')) not between 1 and 80 then return jsonb_build_object('ok', false, 'error', 'folder'); end if;
  insert into public.job_folders(job, device, path, by) values (p_job, p_device, p_path, public._desk_actor(s))
    on conflict (job, device) do update set path = excluded.path, by = excluded.by, at = now();
  return jsonb_build_object('ok', true);
end $$;

-- The owner's settings: 'helpers' = GLO people who may work on Candid Cine Frame jobs, 'shortcuts' = the apps beside a job, 'settings' = {lockAfter, idleAfter} in minutes.
create or replace function public.desk_set(p_key text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me();
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if public._desk_role(s) <> 'owner' then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  if p_key not in ('helpers', 'shortcuts', 'settings') or jsonb_typeof(p_data) is distinct from (case when p_key = 'settings' then 'object' else 'array' end) or length(p_data::text) > 20000 then return jsonb_build_object('ok', false, 'error', 'details'); end if;
  insert into public.desk_cfg(key, data, by) values (p_key, p_data, 'vasanth') on conflict (key) do update set data = excluded.data, by = excluded.by, at = now();
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public._desk_role(public.pin_sessions), public._desk_actor(public.pin_sessions), public._desk_name(text), public._desk_step(text, text), public._desk_parts(jsonb),
  public._desk_job(text, jsonb), public.desk_home(text), public.desk_act(text, text, text, text, text, timestamptz, text), public.desk_undo(text),
  public.desk_new_job(text, text, text, text, text, text), public.desk_folder(text, text, text), public.desk_set(text, jsonb) from public, anon, authenticated;
grant execute on function public.desk_home(text), public.desk_act(text, text, text, text, text, timestamptz, text), public.desk_undo(text),
  public.desk_new_job(text, text, text, text, text, text), public.desk_folder(text, text, text), public.desk_set(text, jsonb) to authenticated;

-- ===== Work times (stage 3) =====
-- One row: one person, on one job, in one work app, in one folder, from when to when. Only work apps from the owner's list.
-- Never: keys, pictures of the screen, web pages, or which other app was open. Never used for pay.
create table if not exists public.work_sessions (
  id text primary key, co text not null, sid text not null, job text, part text, app text not null, app_name text not null, folder text,
  files jsonb not null default '{}', saved jsonb not null default '[]', saved_count int not null default 0,   -- files: name -> active seconds
  start_at timestamptz not null, end_at timestamptz not null, active_s int not null, idle_s int not null, device text, src text, saved_at timestamptz not null default now(),
  check (end_at >= start_at and active_s >= 0 and idle_s >= 0));
create index if not exists work_sessions_job on public.work_sessions (job, start_at desc);
create index if not exists work_sessions_who on public.work_sessions (co, sid, start_at desc);
create index if not exists work_sessions_day on public.work_sessions (start_at desc);
alter table public.work_live add column if not exists app text, add column if not exists seen_at timestamptz, add column if not exists app_src text;   -- which app, and when the Mac last said so
alter table public.work_sessions enable row level security;
revoke all on public.work_sessions from anon, authenticated;
grant select on public.work_sessions to authenticated;
drop policy if exists work_sessions_owner on public.work_sessions;
create policy work_sessions_owner on public.work_sessions for select to authenticated using (split_part((select public.pin_who()), '|', 1) = 'owner');

-- Two apps report here: AI Studio (src 'aistudio') and the GLO Photo app (src 'photoapp', GLO's people and GLO's orders only).
-- A job is a Candid Cine Frame job, or a GLO order (passport photos, prints, frames, albums): 'gd:' and the order's id. GLO's are for GLO's people and the owner.
create or replace function public._work_may(s public.pin_sessions, j text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when j like 'gd:%' then s.co = 'gd' and exists (select 1 from public.docs where path = 'co/gd/orders/' || substr(j, 4))
    else public._desk_role(s) <> 'none' and exists (select 1 from public.docs where path = 'co/ccf/jobs/' || j) end $$;
create or replace function public._work_label(j text) returns text
language sql stable security definer set search_path = public as $$
  select case when j like 'gd:%' then (select concat_ws(' · ', data->>'no', nullif(data->>'name', '')) from public.docs where path = 'co/gd/orders/' || substr(j, 4))
    else (select concat_ws(' · ', data->>'no', coalesce(nullif(data->>'title', ''), data->>'client')) from public.docs where path = 'co/ccf/jobs/' || j) end $$;
create or replace function public._work_part(j text, p text) returns text      -- a GLO order has no parts, only an album is one
language sql stable security definer set search_path = public as $$
  select case when j like 'gd:%' then (select 'album' from public.docs where path = 'co/gd/orders/' || substr(j, 4) and jsonb_typeof(data->'album') = 'object')
    when j is not null and p in ('photo', 'album', 'video') then p end $$;
-- May this app report for this person? The Photo app: only GLO's people, and only after they accepted its own notice (notice_accept with p_app 'photoapp').
create or replace function public._work_src(s public.pin_sessions, p_src text) returns text
language sql stable security definer set search_path = public as $$
  select case when p_src is distinct from 'photoapp' then null when s.co <> 'gd' then 'company'
    when not exists (select 1 from public.notice_accepts n where n.co = s.co and n.sid = s.sid and n.app = 'photoapp') then 'notice' end $$;
revoke all on function public._work_may(public.pin_sessions, text), public._work_label(text), public._work_part(text, text), public._work_src(public.pin_sessions, text) from public, anon, authenticated;

-- Saves up to 100 rows for the person of the PIN sign-in. The same row may come again, longer than before or moved to another job.
-- p_now is the Mac's own clock at this moment: a Mac whose clock is wrong is put right. Answers with the ids it could not take.
create or replace function public.work_save(p_list jsonb, p_now timestamptz, p_live text default null, p_device text default null, p_src text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); x jsonb; off interval; a timestamptz; b timestamptz; act int; idl int; bad jsonb := '[]'; j text; n int;
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if public._work_src(s, p_src) is not null then return jsonb_build_object('ok', false, 'error', public._work_src(s, p_src)); end if;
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
      insert into public.work_sessions as w (id, co, sid, job, part, app, app_name, folder, files, saved, saved_count, start_at, end_at, active_s, idle_s, device, src)
        values (x->>'id', s.co, s.sid, j, public._work_part(j, x->>'part'), x->>'app', left(coalesce(x->>'name', x->>'app'), 80), left(x->>'folder', 1000),
          coalesce(x->'files', '{}'), coalesce(x->'saved', '[]'), greatest(coalesce((x->>'savedCount')::int, 0), 0), a, b, act, idl, left(p_device, 80), left(p_src, 40))
        on conflict (id) do update set job = excluded.job, part = excluded.part, folder = excluded.folder, files = excluded.files, saved = excluded.saved, saved_count = excluded.saved_count,
          end_at = excluded.end_at, active_s = excluded.active_s, idle_s = excluded.idle_s, saved_at = now()
          where w.co = s.co and w.sid = s.sid and excluded.end_at >= w.end_at - interval '2 minutes';
      get diagnostics n = row_count;
      if n = 0 and not exists (select 1 from public.work_sessions where id = x->>'id' and co = s.co and sid = s.sid) then raise exception 'bad row'; end if;
    exception when others then bad := bad || jsonb_build_array(x->'id'); end;
  end loop;
  -- "currently working on": the app in front, or nothing while no work app is. With both apps open, one that sees nothing does not wipe what the other sees.
  insert into public.work_live as w (co, sid, since, src, app, seen_at, app_src) values (s.co, s.sid, now(), p_src, left(p_live, 80), now(), p_src)
    on conflict (co, sid) do update set app = excluded.app, seen_at = excluded.seen_at, app_src = excluded.app_src
      where excluded.app is not null or w.app is null or w.app_src is not distinct from excluded.app_src or w.seen_at is null or w.seen_at < now() - interval '3 minutes';
  return jsonb_build_object('ok', true, 'bad', bad);
end $$;

-- The GLO order this person works on from now (an order's id), or null: on none any more. For the Photo app; AI Studio's jobs go through desk_act.
-- A late one (written without internet) never takes the place of a newer one, and null only ends what the Photo app itself began.
create or replace function public.work_on(p_order text, p_at timestamptz default null, p_src text default 'photoapp') returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); j text := 'gd:' || p_order; t timestamptz := least(coalesce(p_at, now()), now());
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if p_src is distinct from 'photoapp' then return jsonb_build_object('ok', false, 'error', 'details'); end if;
  if public._work_src(s, p_src) is not null then return jsonb_build_object('ok', false, 'error', public._work_src(s, p_src)); end if;
  if t > now() - interval '3 minutes' then t := now(); end if;                    -- on time: the server's clock
  if p_order is null then
    update public.work_live set job = null, part = null, since = t where co = s.co and sid = s.sid and src = p_src and job is not null and since <= t;
    return jsonb_build_object('ok', true, 'done', found);
  end if;
  if not public._work_may(s, j) then return jsonb_build_object('ok', false, 'error', 'job'); end if;
  insert into public.work_live as w (co, sid, job, part, since, src) values (s.co, s.sid, j, public._work_part(j, null), t, p_src)
    on conflict (co, sid) do update set job = excluded.job, part = excluded.part, src = excluded.src, since = excluded.since
      where w.since <= excluded.since and w.job is distinct from excluded.job;
  return jsonb_build_object('ok', true, 'done', found, 'label', public._work_label(j));
end $$;

-- Both apps may be open on one Mac and both see Photoshop in front. Both rows are kept; the seconds AI Studio has too are not counted twice.
create or replace function public._work_twice(w public.work_sessions) returns int
language sql stable security definer set search_path = public as $$
  select case when w.src is distinct from 'photoapp' then 0 else coalesce((select sum(extract(epoch from least(a.end_at, w.end_at) - greatest(a.start_at, w.start_at)))::int
    from public.work_sessions a where a.co = w.co and a.sid = w.sid and lower(a.app) = lower(w.app) and a.src is distinct from 'photoapp' and a.start_at < w.end_at and a.end_at > w.start_at), 0) end $$;

-- One day of one's own. The owner may ask for anybody's ('ccf:id').
create or replace function public.work_day(p_day date default null, p_who text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); d date := coalesce(p_day, (now() at time zone 'Asia/Colombo')::date); c text := s.co; i text := s.sid;
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if p_who is not null and p_who <> s.co || ':' || s.sid then
    if public._desk_role(s) <> 'owner' then return jsonb_build_object('ok', false, 'error', 'no'); end if;
    c := split_part(p_who, ':', 1); i := split_part(p_who, ':', 2);
  end if;
  return jsonb_build_object('ok', true, 'day', d, 'rows', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'job', w.job, 'label', public._work_label(w.job),
      'part', w.part, 'app', w.app, 'name', w.app_name, 'folder', w.folder, 'files', w.files, 'saved', w.saved, 'savedCount', w.saved_count, 'start', w.start_at, 'end', w.end_at, 'active', greatest(w.active_s - public._work_twice(w), 0), 'idle', case when public._work_twice(w) > 0 then 0 else w.idle_s end, 'src', w.src) order by w.start_at), '[]')
    from public.work_sessions w where w.co = c and w.sid = i and w.start_at >= d::timestamp at time zone 'Asia/Colombo' and w.start_at < (d + 1)::timestamp at time zone 'Asia/Colombo'));
end $$;
revoke all on function public._work_twice(public.work_sessions), public.work_on(text, timestamptz, text), public.work_save(jsonb, timestamptz, text, text, text), public.work_day(date, text) from public, anon, authenticated;
grant execute on function public.work_on(text, timestamptz, text), public.work_save(jsonb, timestamptz, text, text, text), public.work_day(date, text) to authenticated;

-- ===== Where somebody clocked in and went home (stage 4) =====
-- Not in the attendance records: every studio device can read those. Here only the owner reads, and each person writes only their own.
create table if not exists public.clock_places (
  id text primary key, co text not null, sid text not null, type text not null check (type in ('in', 'out')), at timestamptz not null,
  lat double precision, lon double precision, acc double precision, device text, src text, saved_at timestamptz not null default now(),
  check ((lat is null) = (lon is null) and (lat is null or (lat between -90 and 90 and lon between -180 and 180))));
create index if not exists clock_places_who on public.clock_places (co, sid, at desc);
alter table public.clock_places enable row level security;
revoke all on public.clock_places from anon, authenticated;
grant select on public.clock_places to authenticated;
drop policy if exists clock_places_owner on public.clock_places;
create policy clock_places_owner on public.clock_places for select to authenticated using (split_part((select public.pin_who()), '|', 1) = 'owner');

-- p_id is the id of the clock tap. Without a place (no Wi-Fi, no permission) only the Mac's name is kept.
-- One place for the clock-in of a day: a second one changes nothing. Going home may come again after a corrected tap, so all are kept.
create or replace function public.clock_place(p_id text, p_type text, p_at timestamptz, p_lat double precision default null, p_lon double precision default null, p_acc double precision default null, p_device text default null, p_src text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); t timestamptz := least(coalesce(p_at, now()), now());
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if coalesce(p_id, '') !~ '^[a-z0-9]{10,40}$' then return jsonb_build_object('ok', false, 'error', 'id'); end if;
  if coalesce(p_type, '') not in ('in', 'out') or (p_lat is null) <> (p_lon is null) or (p_lat is not null and not (p_lat between -90 and 90 and p_lon between -180 and 180)) then return jsonb_build_object('ok', false, 'error', 'details'); end if;
  if p_type = 'out' or not exists (select 1 from public.clock_places where co = s.co and sid = s.sid and type = 'in' and (at at time zone 'Asia/Colombo')::date = (t at time zone 'Asia/Colombo')::date) then
    insert into public.clock_places(id, co, sid, type, at, lat, lon, acc, device, src) values (p_id, s.co, s.sid, p_type, t, p_lat, p_lon, p_acc, left(p_device, 80), left(p_src, 40)) on conflict (id) do nothing;
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.clock_place(text, text, timestamptz, double precision, double precision, double precision, text, text) from public, anon, authenticated;
grant execute on function public.clock_place(text, text, timestamptz, double precision, double precision, double precision, text, text) to authenticated;

-- ===== The Management app's chat (stage 5) =====
-- The same messages, in the same place (docs, co/ccf/chat), with the same rules of who sees what. People see each other as there.
-- A channel: all, all~gd, all~ccf, dm~a~b (ids in order) or job~<id>.
create or replace function public._chat_people() returns table (id text, name text, gd boolean, ccf boolean)
language sql stable security definer set search_path = public as $$
  select x.id, coalesce(max(x.name) filter (where x.gd), max(x.name)), bool_or(x.gd), bool_or(not x.gd) from (
    select case when o->>'role' = 'owner' then 'vasanth' else o->>'id' end id, o->>'name' name, d.path = 'co/gd/cfg/staff' gd
    from public.docs d, jsonb_array_elements(case when jsonb_typeof(d.data->'list') = 'array' then d.data->'list' else '[]' end) o
    where d.path in ('co/gd/cfg/staff', 'co/ccf/cfg/team') and o->>'id' is not null and coalesce(o->>'active', 'true') <> 'false' and coalesce(o->>'role', '') <> 'freelancer') x group by x.id $$;

-- may this person read and write there?
create or replace function public._chat_may(s public.pin_sessions, ch text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare me text := public._desk_actor(s); a record; b record; o text;
begin
  select * into a from public._chat_people() p where p.id = me;
  if a.id is null and me <> 'vasanth' then return false; end if;
  if ch = 'all' then return true; end if;
  if ch in ('all~gd', 'all~ccf') then return me = 'vasanth' or case ch when 'all~gd' then a.gd else a.ccf end; end if;
  if ch ~ '^job~[A-Za-z0-9_-]{1,60}$' then
    if not exists (select 1 from public.docs where path = 'co/ccf/jobs/' || substr(ch, 5)) then return false; end if;
    return me = 'vasanth' or a.ccf or (public._desk_role(s) = 'helper' and exists (select 1 from public.desk_moves m where m.job = substr(ch, 5) and m.co = s.co and m.sid = s.sid and m.undone_at is null));
  end if;
  if ch ~ '^dm~[^~]+~[^~]+$' then
    if me = split_part(ch, '~', 2) then o := split_part(ch, '~', 3); elsif me = split_part(ch, '~', 3) then o := split_part(ch, '~', 2); else return false; end if;
    if o = me or ch <> 'dm~' || least(o collate "C", me collate "C") || '~' || greatest(o collate "C", me collate "C") then return false; end if;
    select * into b from public._chat_people() p where p.id = o;
    return (b.id is not null or o = 'vasanth') and (me = 'vasanth' or o = 'vasanth' or (a.gd and b.gd) or (a.ccf and b.ccf));
  end if;
  return false;
end $$;

-- The list of chats: teams, people, and jobs that concern this person; the last words and what is not read yet.
create or replace function public.chat_home() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); me text; rd jsonb; cl jsonb;
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  me := public._desk_actor(s);
  select coalesce(data->'ch', '{}'), coalesce(data->'clr', '{}') into rd, cl from public.docs where path = 'co/ccf/reads/' || me;
  rd := coalesce(rd, '{}'); cl := coalesce(cl, '{}');
  return jsonb_build_object('ok', true, 'me', me, 'chats', (
    with names as (select * from public._chat_people()),
    want as (
      select c ch, case c when 'all' then 'Everyone' when 'all~gd' then 'GLO DIGITAL team' else 'Candid Cine Frame team' end title, 'team' kind, n from unnest(array['all', 'all~ccf', 'all~gd']) with ordinality u(c, n)
      union all select 'dm~' || least(p.id collate "C", me collate "C") || '~' || greatest(p.id collate "C", me collate "C"), p.name, 'person', case when p.id = 'vasanth' then 4 else 5 end from names p where p.id <> me
      union all select distinct 'job~' || split_part(j.path, '/', 4), concat_ws(' · ', j.data->>'no', coalesce(nullif(j.data->>'title', ''), j.data->>'client')), 'job', 6 from public.docs j
        where j.coll = 'co/ccf/jobs' and coalesce(j.data->>'status', 'active') = 'active' and exists (select 1 from public.docs c where c.coll = 'co/ccf/chat' and c.data->>'ch' = 'job~' || split_part(j.path, '/', 4))
          -- the people the Management app counts to a job: its team, crew, whoever ticked a step or wrote there
          and (me = 'vasanth' or me in (select v from jsonb_each_text(case when jsonb_typeof(j.data->'team') = 'object' then j.data->'team' else '{}' end) t(k, v))
            or exists (select 1 from jsonb_each(case when jsonb_typeof(j.data->'steps') = 'object' then j.data->'steps' else '{}' end) t where t.value->>'by' = me)
            or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(j.data->'events') = 'array' then j.data->'events' else '[]' end) e, jsonb_array_elements(case when jsonb_typeof(e->'crew') = 'array' then e->'crew' else '[]' end) w where w->>'who' = me)
            or exists (select 1 from public.docs c where c.coll = 'co/ccf/chat' and c.data->>'ch' = 'job~' || split_part(j.path, '/', 4) and c.data->>'from' = me)))
    select coalesce(jsonb_agg(jsonb_build_object('ch', w.ch, 'title', w.title, 'kind', w.kind, 'unread', u.n, 'at', l.data->>'ts', 'from', public._desk_name(l.data->>'from'),
        'text', left(case when coalesce(l.data->>'text', '') <> '' then l.data->>'text' when l.data ? 'img' then '📷' when l.data ? 'aud' then '🎤' end, 120)) order by w.n, l.data->>'ts' desc nulls last, w.title), '[]')
    from want w
      left join lateral (select c.data from public.docs c where c.coll = 'co/ccf/chat' and c.data->>'ch' = w.ch and c.data->>'ts' > coalesce(cl->>w.ch, '') order by c.data->>'ts' desc limit 1) l on true
      cross join lateral (select count(*) n from public.docs c where c.coll = 'co/ccf/chat' and c.data->>'ch' = w.ch and c.data->>'from' <> me and c.data->>'ts' > greatest(coalesce(rd->>w.ch, ''), coalesce(cl->>w.ch, ''))) u
    where public._chat_may(s, w.ch)));
end $$;

-- The last 80 messages; p_before: older than this time. Pictures and voice only as a mark, see chat_picture.
create or replace function public.chat_open(p_ch text, p_before text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); me text; cl text;
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if not public._chat_may(s, coalesce(p_ch, '')) then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  me := public._desk_actor(s); select data->'clr'->>p_ch into cl from public.docs where path = 'co/ccf/reads/' || me;
  return jsonb_build_object('ok', true, 'messages', (select coalesce(jsonb_agg(jsonb_build_object('id', split_part(x.path, '/', 4), 'from', x.data->>'from', 'name', public._desk_name(x.data->>'from'), 'mine', x.data->>'from' = me,
      'text', coalesce(x.data->>'text', ''), 'at', x.data->>'ts', 'important', coalesce(x.data->>'imp', '') = 'true', 'picture', x.data ? 'img', 'voice', x.data ? 'aud',
      'seen', case when x.data->>'from' = me then (select coalesce(jsonb_agg(public._desk_name(split_part(r.path, '/', 4))), '[]') from public.docs r where r.coll = 'co/ccf/reads' and split_part(r.path, '/', 4) <> me and r.data->'ch'->>p_ch >= x.data->>'ts') end) order by x.data->>'ts'), '[]')
    from (select path, data from public.docs where coll = 'co/ccf/chat' and data->>'ch' = p_ch and data->>'ts' > coalesce(cl, '') and (p_before is null or data->>'ts' < p_before) order by data->>'ts' desc limit 80) x));
end $$;

create or replace function public.chat_picture(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); d jsonb;
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  select data into d from public.docs where path = 'co/ccf/chat/' || p_id and coll = 'co/ccf/chat';
  if d is null or not public._chat_may(s, d->>'ch') then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  return jsonb_build_object('ok', true, 'data', d->>'img');
end $$;

-- p_id makes a repeat send harmless. The time is the server's, so that a message written without internet is not taken for an old, read one.
create or replace function public.chat_send(p_id text, p_ch text, p_text text, p_img text default null, p_src text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); p text; ts text := to_char(clock_timestamp() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if coalesce(p_id, '') !~ '^[a-z0-9]{10,40}$' then return jsonb_build_object('ok', false, 'error', 'id'); end if;
  if not public._chat_may(s, coalesce(p_ch, '')) then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  if (btrim(coalesce(p_text, '')) = '' and p_img is null) or length(p_text) > 2000 or length(p_img) > 600000 or (p_img is not null and p_img !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$') then return jsonb_build_object('ok', false, 'error', 'message'); end if;
  p := 'co/ccf/chat/' || p_ch || '~' || p_id;
  insert into public.docs(path, coll, data, ts, updated_at) values (p, 'co/ccf/chat',
    jsonb_build_object('ch', p_ch, 'from', public._desk_actor(s), 'text', btrim(coalesce(p_text, '')), 'ts', ts, 'src', coalesce(p_src, 'app')) || case when p_img is null then '{}' else jsonb_build_object('img', p_img) end, ts, clock_timestamp())
    on conflict (path) do nothing;
  return jsonb_build_object('ok', true);
end $$;

-- read up to now: the same mark the Management app uses, so that both agree
create or replace function public.chat_read(p_ch text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); me text; nowts text := to_char(clock_timestamp() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if not public._chat_may(s, coalesce(p_ch, '')) then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  me := public._desk_actor(s);
  insert into public.docs as d (path, coll, data, ts, updated_at) values ('co/ccf/reads/' || me, 'co/ccf/reads', jsonb_build_object('ch', jsonb_build_object(p_ch, nowts)), nowts, clock_timestamp())
    on conflict (path) do update set data = d.data || jsonb_build_object('ch', coalesce(d.data->'ch', '{}') || jsonb_build_object(p_ch, nowts)), updated_at = clock_timestamp();
  return jsonb_build_object('ok', true);
end $$;

-- ===== The owner's live view =====
-- Who works on what at this moment, their minutes today, and where they clocked in. Only for the owner.
create or replace function public.desk_live() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d0 timestamptz := (now() at time zone 'Asia/Colombo')::date::timestamp at time zone 'Asia/Colombo';
begin
  if split_part(public.pin_who(), '|', 1) <> 'owner' then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  return jsonb_build_object('ok', true, 'people', (select coalesce(jsonb_agg(jsonb_build_object('who', x.co || ':' || x.sid, 'name', public._desk_name(x.sid), 'co', x.co,
      'job', l.job, 'src', l.src, 'label', public._work_label(l.job), 'part', l.part, 'since', l.since,
      'app', case when l.seen_at > now() - interval '3 minutes' then l.app end, 'seen', l.seen_at,
      'jobs', (select coalesce(jsonb_agg(jsonb_build_object('job', g.job, 'label', public._work_label(g.job), 'active', g.a, 'idle', g.i) order by g.a desc), '[]')
        from (select w.job, sum(greatest(w.active_s - public._work_twice(w), 0)) a, sum(case when public._work_twice(w) > 0 then 0 else w.idle_s end) i from public.work_sessions w where w.co = x.co and w.sid = x.sid and w.start_at >= d0 group by w.job) g),
      'places', (select coalesce(jsonb_agg(jsonb_build_object('type', p.type, 'at', p.at, 'lat', p.lat, 'lon', p.lon, 'acc', p.acc, 'device', p.device) order by p.at), '[]') from public.clock_places p where p.co = x.co and p.sid = x.sid and p.at >= d0)) order by l.seen_at desc nulls last), '[]')
    from (select co, sid from public.work_live where seen_at >= d0 or since >= d0 union select co, sid from public.work_sessions where start_at >= d0 union select co, sid from public.clock_places where at >= d0) x left join public.work_live l on l.co = x.co and l.sid = x.sid));
end $$;
revoke all on function public._chat_people(), public._chat_may(public.pin_sessions, text), public.chat_home(), public.chat_open(text, text), public.chat_picture(text), public.chat_send(text, text, text, text, text), public.chat_read(text), public.desk_live() from public, anon, authenticated;
grant execute on function public.chat_home(), public.chat_open(text, text), public.chat_picture(text), public.chat_send(text, text, text, text, text), public.chat_read(text), public.desk_live() to authenticated;
