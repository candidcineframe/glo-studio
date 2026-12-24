-- AI Studio on the staff's Macs: the notice about what is recorded, and the job screen.
-- Needs setup-pin.sql, setup-read-limits.sql, setup-rec-lock.sql and setup-staff-apps.sql. Adds tables and functions, changes no table or rule
-- that was there. Safe to run twice.
-- Undo: drop the functions notice_*, desk_* and _desk_*. Keep the tables: notice_accepts holds the staff's consent, desk_moves who did what.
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
    'working', (select jsonb_build_object('job', w.job, 'part', w.part, 'since', w.since) from public.work_live w where w.co = s.co and w.sid = s.sid and w.job is not null and w.since > now() - interval '18 hours'),
    'recent', (select coalesce(jsonb_agg(distinct m.job), '[]') from public.desk_moves m where m.co = s.co and m.sid = s.sid and m.undone_at is null and m.at > now() - interval '30 days'),
    'shortcuts', (select data from public.desk_cfg where key = 'shortcuts'));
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
    update public.work_live set job = null, part = null, since = t, src = p_src where co = s.co and sid = s.sid and since <= t;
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

-- The owner's settings: 'helpers' = GLO people who may work on Candid Cine Frame jobs, 'shortcuts' = the apps beside a job.
create or replace function public.desk_set(p_key text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me();
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if public._desk_role(s) <> 'owner' then return jsonb_build_object('ok', false, 'error', 'no'); end if;
  if p_key not in ('helpers', 'shortcuts') or jsonb_typeof(p_data) is distinct from 'array' or length(p_data::text) > 20000 then return jsonb_build_object('ok', false, 'error', 'details'); end if;
  insert into public.desk_cfg(key, data, by) values (p_key, p_data, 'vasanth') on conflict (key) do update set data = excluded.data, by = excluded.by, at = now();
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public._desk_role(public.pin_sessions), public._desk_actor(public.pin_sessions), public._desk_name(text), public._desk_step(text, text), public._desk_parts(jsonb),
  public._desk_job(text, jsonb), public.desk_home(text), public.desk_act(text, text, text, text, text, timestamptz, text), public.desk_undo(text),
  public.desk_new_job(text, text, text, text, text, text), public.desk_folder(text, text, text), public.desk_set(text, jsonb) from public, anon, authenticated;
grant execute on function public.desk_home(text), public.desk_act(text, text, text, text, text, timestamptz, text), public.desk_undo(text),
  public.desk_new_job(text, text, text, text, text, text), public.desk_folder(text, text, text), public.desk_set(text, jsonb) to authenticated;
