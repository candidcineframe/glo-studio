-- Staff link: the server half of staff/ (staff's own phones). On the live database since 25 Dec 2026.
-- Needs setup-pin.sql, setup-read-limits.sql and setup-roster.sql. Adds three small tables and functions, and one extra rule on docs
-- (reasons for leave, emergencies, files sent from phones and CCF suggestions can be read only by the owner). Changes no existing table, function or rule.
-- Why like this: every studio device shares one sign-in that can read almost everything, so it must never be on a personal phone. A staff phone has no
-- sign-in at all. It holds a long secret of its own (only its hash is kept here) and can call ONE function, staff_link(), which gives that one person
-- their own roster, work, leave, emergencies and chats of their own company, and nothing else (no prices, no customer phone numbers).
-- Safe to run twice. Undo: drop policies "staff link private", "add", "change", "remove" and "private digi" on public.docs; drop function public.staff_link(text, text, jsonb); drop table public.link_phones, public.link_codes, public.link_tries, public.link_chat, public.link_push, public.link_alert, public.link_keys; (and the _sl_ functions)
create table if not exists public.link_phones (
  id text primary key default encode(extensions.gen_random_bytes(8), 'hex'), token_hash text not null unique, co text not null, sid text not null,
  lang text not null default 'en', made_at timestamptz not null default now(), seen_at timestamptz, pin_at timestamptz, off boolean not null default false);
create table if not exists public.link_codes (code_hash text primary key, co text not null, sid text not null, until timestamptz not null);
create table if not exists public.link_tries (at timestamptz not null default now());
-- chat without its photos and sounds: a phone asks every 15 seconds, and reading the full messages each time would mean reading every photo again
create table if not exists public.link_chat (path text primary key, upd timestamptz, ch text, sender text, body text, ts text, x jsonb not null default '{}');
-- alerts while the app is closed (setup-staff-alerts.sql): where to reach a phone, what is waiting to ring, and the studio's key pair
create table if not exists public.link_push (phone text primary key references public.link_phones(id) on delete cascade, endpoint text not null unique, p256dh text not null, auth text not null, at timestamptz not null default now());
create table if not exists public.link_alert (id text primary key, at timestamptz not null default now(), co text, k text not null, who text, ch text, imp boolean not null default false, sent timestamptz);
create table if not exists public.link_keys (id int primary key check (id = 1), pub text, priv text, url text, apikey text);
alter table public.link_push enable row level security; alter table public.link_alert enable row level security; alter table public.link_keys enable row level security;
revoke all on public.link_push, public.link_alert, public.link_keys from public, anon, authenticated;
alter table public.link_phones enable row level security; alter table public.link_codes enable row level security; alter table public.link_tries enable row level security; alter table public.link_chat enable row level security;
revoke all on public.link_phones, public.link_codes, public.link_tries, public.link_chat from public, anon, authenticated;

create or replace function public._sl_hash(t text) returns text language sql immutable set search_path = pg_catalog as $$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
create or replace function public._sl_iso(t timestamptz) returns text language sql immutable set search_path = pg_catalog as $$ select to_char(t at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') $$;
create or replace function public._sl_day(t timestamptz) returns text language sql immutable set search_path = pg_catalog as $$ select to_char(t at time zone 'Asia/Colombo', 'YYYY-MM-DD') $$;
-- working people of one company, in the order of its staff list
create or replace function public._sl_people(p_co text) returns table(id text, name text, role text, n bigint) language sql stable security definer set search_path = public as $$
  select o->>'id', o->>'name', coalesce(o->>'role', ''), x.n from public.docs d, jsonb_array_elements(d.data->'list') with ordinality x(o, n)
  where d.path = case p_co when 'gd' then 'co/gd/cfg/staff' when 'ccf' then 'co/ccf/cfg/team' end and coalesce((o->>'active')::boolean, true) and coalesce(o->>'role', '') <> 'freelancer' $$;
-- the owner is 'vasanth' in chat, whatever the staff list calls them
create or replace function public._sl_cid(p_co text, p_sid text) returns text language sql stable security definer set search_path = public as $$
  select case when (select role from public._sl_people(p_co) where id = p_sid) = 'owner' then 'vasanth' else p_sid end $$;
create or replace function public._sl_dm(a text, b text) returns text language sql immutable set search_path = pg_catalog as $$
  select 'dm~' || least(a collate "C", b collate "C") || '~' || greatest(a collate "C", b collate "C") $$;
create or replace function public._sl_say(p_id text, p_ch text, p_from text, p_text text, p_x jsonb default '{}') returns void language sql security definer set search_path = public as $$
  insert into public.docs(path, coll, ts, updated_at, data) values ('co/ccf/chat/' || p_id, 'co/ccf/chat', public._sl_iso(now()), now(),
    jsonb_build_object('ch', p_ch, 'from', p_from, 'text', left(p_text, 2000), 'ts', public._sl_iso(now()), 'src', 'staff') || p_x) on conflict (path) do nothing $$;
create or replace function public._sl_put(p_path text, p_data jsonb) returns void language sql security definer set search_path = public as $$
  insert into public.docs(path, coll, updated_at, data) values (p_path, regexp_replace(p_path, '/[^/]+$', ''), now(), p_data)
  on conflict (path) do update set data = excluded.data, updated_at = now() $$;
create or replace function public._sl_list(p_coll text) returns table(id text, data jsonb) language sql stable security definer set search_path = public as $$
  select regexp_replace(path, '^.*/', ''), data from public.docs where coll = p_coll $$;
create or replace function public._sl_id(prefix text) returns text language sql volatile set search_path = public, extensions as $$ select prefix || encode(extensions.gen_random_bytes(9), 'hex') $$;
create or replace function public._sl_off(p_co text) returns jsonb language sql stable security definer set search_path = public as $$   -- {day: [ids]}: from yesterday's month to 4 months ahead
  select coalesce(jsonb_object_agg(d, ids), '{}') from (select d, jsonb_agg(distinct who) ids from (
    select e.key who, x d from public._sl_list('co/gd/roster') r, jsonb_each(case when jsonb_typeof(r.data->'leave') = 'object' then r.data->'leave' else '{}' end) e, jsonb_array_elements_text(e.value) x where p_co = 'gd'
    union all select l->>'who', l->>'date' from public.docs, jsonb_array_elements(case when jsonb_typeof(data->'list') = 'array' then data->'list' else '[]' end) l where p_co = 'ccf' and path = 'co/ccf/cfg/leave' and coalesce(l->>'kind', '') <> 'half') a
    where d >= left(public._sl_day(now() - interval '1 day'), 7) and d <= public._sl_day(now() + interval '130 days') and who in (select id from public._sl_people(p_co)) group by d) b $$;
create or replace function public._sl_jobs(p_co text) returns table(id text, name text, item text, due text, status text, who text) language sql stable security definer set search_path = public as $$   -- open GLO DIGITAL jobs; never a price or a phone number
  select o.id, coalesce(nullif(data->>'name', ''), data->>'no'), coalesce((select string_agg((l->>'name') || case when coalesce(l->>'qty', '1') <> '1' then ' × ' || (l->>'qty') else '' end, ', ') from jsonb_array_elements(case when jsonb_typeof(data->'lines') = 'array' then data->'lines' else '[]' end) l), ''),
    data->>'due', case when data->>'status' = 'new' and coalesce(data->>'accepted', '') <> '' then 'accepted' else data->>'status' end, data->>'assignee'
  from public._sl_list('co/gd/orders') o where p_co = 'gd' and data->>'status' in ('new', 'progress', 'approval', 'supplier', 'selection') and coalesce(data->>'due', '') <> '' $$;
create or replace function public._sl_shoots(p_co text) returns table(id text, name text, kind text, venue text, day text, tm text, crew jsonb) language sql stable security definer set search_path = public as $$
  select j.id || '~' || coalesce(e->>'id', n::text), coalesce(nullif(data->>'client', ''), data->>'title'), coalesce(e->>'name', ''), coalesce(e->>'venue', ''), e->>'date', coalesce(nullif(e->>'time', ''), '00:00'),
    coalesce((select jsonb_agg(c->>'who') from jsonb_array_elements(case when jsonb_typeof(e->'crew') = 'array' then e->'crew' else '[]' end) c), '[]')
  from public._sl_list('co/ccf/jobs') j, jsonb_array_elements(case when jsonb_typeof(data->'events') = 'array' then data->'events' else '[]' end) with ordinality x(e, n)
  where p_co = 'ccf' and coalesce(data->>'status', '') not in ('cancelled') and e->>'date' >= public._sl_day(now()) $$;
create or replace function public._sl_give(p_id text, p_job text, p_from text, p_to text, p_lang text) returns void language plpgsql security definer set search_path = public as $$
declare o record;
begin
  select * into o from public._sl_jobs('gd') where id = p_job;
  update public.docs set data = data || '{"st":"off"}', updated_at = now() where coll = 'co/gd/handover' and data->>'job' = p_job and data->>'st' = 'asked';
  perform public._sl_put('co/gd/handover/' || p_id, jsonb_build_object('job', p_job, 'from', p_from, 'to', p_to, 'st', 'asked', 'ts', public._sl_iso(now())));
  perform public._sl_say(p_id, public._sl_dm(p_from, p_to), p_from, case when p_lang = 'ta' then 'இந்த வேலையை எடுக்க முடியுமா? ' else 'Can you take this job? ' end || o.name || ', ' || o.item);
end $$;
create or replace function public._sl_assign(p_job text, p_to text, p_by text, p_note text) returns void language sql security definer set search_path = public as $$   -- the same note in the job's own history as in the management app
  update public.docs set updated_at = now(), data = data || jsonb_build_object('assignee', p_to, 'log', coalesce(data->'log', '[]') || jsonb_build_array(jsonb_build_object('ts', public._sl_iso(now()), 's', data->>'status', 'by', p_by, 'note', p_note)))
  where path = 'co/gd/orders/' || p_job $$;

-- copy new and changed messages into link_chat
create or replace function public._sl_chat() returns void language sql security definer set search_path = public as $$
  insert into public.link_chat select d.path, d.updated_at, d.data->>'ch', d.data->>'from', coalesce(d.data->>'text', ''), d.data->>'ts',
      jsonb_strip_nulls(jsonb_build_object('img', case when coalesce(d.data->>'img', '') <> '' then 1 end, 'aud', case when coalesce(d.data->>'aud', '') <> '' then 1 end, 'secs', d.data->'secs', 'imp', case when d.data->>'imp' = 'true' then 1 end, 'file', d.data->'file', 're', d.data->'re'))
    from public.docs d where d.coll = 'co/ccf/chat' and not exists (select 1 from public.link_chat c where c.path = d.path and c.upd is not distinct from d.updated_at)
  on conflict (path) do update set upd = excluded.upd, ch = excluded.ch, sender = excluded.sender, body = excluded.body, ts = excluded.ts, x = excluded.x $$;
-- "App improvements": one chat for the staff of both companies (owner, 30 Dec 2026). Off until the owner ticks it in GLO Books, Settings (settings.appsChat)
create or replace function public._sl_apps() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select data->>'appsChat' = 'true' from public.docs where path = 'co/gd/cfg/settings'), false) $$;
-- may this person see this chat? The team of the company, or a chat between them and someone of the same company
create or replace function public._sl_mine(p_ch text, p_co text, p_sid text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(p_ch = 'all~' || p_co or (p_ch = 'all~apps' and public._sl_apps()) or exists (select 1 from public._sl_people(p_co) p where p.id <> p_sid and public._sl_dm(public._sl_cid(p_co, p_sid), public._sl_cid(p_co, p.id)) = p_ch), false) $$;
-- a photo, sound or file as the phone sends it: only plain types, only up to a size
create or replace function public._sl_data(p text, p_kind text, p_max int) returns text language sql immutable set search_path = pg_catalog as $$
  select case when length(p) <= p_max and left(p, 100) ~ (case p_kind when 'img' then '^data:image/jpeg;base64,' when 'aud' then '^data:audio/(mp4|webm|ogg|wav|mpeg)(;codecs=[a-z0-9.]+)?;base64,' else '^data:application/octet-stream;base64,' end)
    and substr(p, strpos(p, ';base64,') + 8) !~ '[^A-Za-z0-9+/=]' then p end $$;
-- the cleaning rule before 29 Dec 2026 (cleanOld() in app.js), kept so older days still show who had which job
create or replace function public._sl_clean_old(p_day text) returns table(i int, job text, sid text, done text) language sql stable security definer set search_path = public as $$
  with cfg as (select data from public.docs where path = 'co/gd/cfg/settings'),
  st as (select o->>'id' id, n from public.docs d, jsonb_array_elements(d.data->'list') with ordinality x(o, n) where d.path = 'co/gd/cfg/staff' and coalesce((o->>'active')::boolean, true)
      and coalesce(o->>'role', '') not in ('owner', 'accountant') and coalesce(o->>'co', '') <> 'ccf'),
  away as (select jsonb_array_elements_text(coalesce(public._sl_off('gd')->p_day, '[]')) id),
  p0 as (select * from st where id not in (select id from away) and not coalesce((select data->'cleanSkip' from cfg), '[]') ? id),
  inn as (select * from p0 where exists (select 1 from public.docs a where a.coll = 'co/gd/att' and a.updated_at > now() - interval '3 days' and a.data->>'sid' = p0.id and a.data->>'type' = 'in' and public._sl_day((a.data->>'ts')::timestamptz) = p_day)),
  p as (select id, row_number() over (order by n) - 1 k, count(*) over () c from (select * from inn where (select count(*) from inn) >= greatest(2, ceil((select count(*) from p0) / 2.0)) union select * from p0 where (select count(*) from inn) < greatest(2, ceil((select count(*) from p0) / 2.0))) q),
  j as (select (n - 1)::int i, v job from jsonb_array_elements_text(case when jsonb_typeof((select data->'cleanJobs' from cfg)) = 'array' and jsonb_array_length((select data->'cleanJobs' from cfg)) > 0 then (select data->'cleanJobs' from cfg) else '["Eating area","Dustbins (empty & right bins)","Sweeping","Mopping"]' end) with ordinality x(v, n)),
  f as (select j.*, (select data->'cleanFixed'->>j.job from cfg) fx from j)
  select f.i, f.job, coalesce(t.data->>'doneBy', case when exists (select 1 from public._sl_people('gd') z where z.id = f.fx) and f.fx not in (select id from away) then f.fx end, p.id), coalesce(t.data->>'doneTs', '')
  from f join p on p.k = ((p_day::date - date '1970-01-01') - 1 + f.i) % p.c left join public.docs t on t.path = 'co/gd/tasks/cl~' || p_day || '~' || f.i and t.data->>'st' = 'done' order by f.i $$;
-- GLO DIGITAL cleaning of one day: the same rule as cleanToday() in app.js, change both together.
-- Rota v2 from 29 Dec 2026 (owner: "Change daily", "One person does both", "Free person, fewest jobs"): planned ahead from the roster only, never from clock-ins.
-- Order: GLO staff in staff-list order, turned one place a day (day number since 1 Jan 1970); roster leave skipped; job i to the i-th person left, round again with fewer people than jobs ("Job = Name" fixed when not on leave).
-- Today only, from the day's start + 15 min (9:00, holidays/Sundays/Poya 10:00): a job whose person had not clocked in by then goes to a free person who had,
-- fewest cleaning jobs done this month before today first, then the turned order. Days before 29 Dec 2026 keep the old rule (_sl_clean_old).
-- 28 Dec 2026 (owner): a cleaner now comes, so the jobs are named "Check and clean: ..." (staff check, and clean only what is not done).
create or replace function public._sl_clean(p_day text) returns table(i int, job text, sid text, done text) language sql stable security definer set search_path = public as $$
  with cfg as (select data from public.docs where path = 'co/gd/cfg/settings'),
  st0 as (select o->>'id' id, n from public.docs d, jsonb_array_elements(d.data->'list') with ordinality x(o, n) where d.path = 'co/gd/cfg/staff' and coalesce((o->>'active')::boolean, true)
      and coalesce(o->>'role', '') not in ('owner', 'accountant') and coalesce(o->>'co', '') <> 'ccf' and not coalesce((select data->'cleanSkip' from cfg), '[]') ? (o->>'id')),
  st as (select id, (row_number() over (order by n) - 1)::int j, (count(*) over ())::int c from st0),
  away as (select jsonb_array_elements_text(coalesce(public._sl_off('gd')->p_day, '[]')) id),
  a as (select id, (((j - (p_day::date - date '1970-01-01')) % c) + c) % c k from st where id not in (select id from away)),
  jb as (select (n - 1)::int i, v job from jsonb_array_elements_text(case when jsonb_typeof((select data->'cleanJobs' from cfg)) = 'array' and jsonb_array_length((select data->'cleanJobs' from cfg)) > 0 then (select data->'cleanJobs' from cfg) else '["Check and clean: Floor (sweep, then mop)","Check and clean: Eating area","Check and clean: Dustbins (empty & right bins)"]' end) with ordinality x(v, n)),
  fx as (select jb.i, jb.job, case when (select data->'cleanFixed'->>jb.job from cfg) in (select id from a) then (select data->'cleanFixed'->>jb.job from cfg) end f from jb),
  q as (select id, k, row_number() over (order by k) rq, count(*) over () qc from a where id not in (select f from fx where f is not null)),
  nj as (select i, row_number() over (order by i) rj from fx where f is null),
  plan as (select fx.i, fx.job, coalesce(fx.f, q.id) sid from fx left join nj on nj.i = fx.i left join q on q.rq = ((nj.rj - 1) % q.qc) + 1),
  dn as (select plan.i, t.data from plan join public.docs t on t.path = 'co/gd/tasks/cl~' || p_day || '~' || plan.i and t.data->>'st' = 'done' and t.data->>'title' = plan.job),
  hol as (select exists (select 1 from public.docs h where h.path = 'co/gd/holidays/' || left(p_day, 7) and (coalesce(h.data->'days'->>p_day, '') <> '' or coalesce(h.data->'types'->p_day, '[]') ? 'poya'))
      or extract(dow from p_day::date) = 0 h),
  cut as (select ((p_day || ' ' || case when (select h from hol) then coalesce(nullif((select data->'payRules'->>'hStart' from cfg), ''), '10:00') else coalesce(nullif((select data->>'startTime' from cfg), ''), '09:00') end)::timestamp
      at time zone 'Asia/Colombo') + interval '15 minutes' t),
  live as (select p_day = public._sl_day(now()) and now() >= (select t from cut) on_),
  pres as (select a.id, a.k from a where (select on_ from live) and exists (select 1 from public.docs x where x.coll = 'co/gd/att' and x.updated_at > now() - interval '3 days' and x.data->>'sid' = a.id and x.data->>'type' = 'in'
      and public._sl_day((x.data->>'ts')::timestamptz) = p_day and (x.data->>'ts')::timestamptz <= (select t from cut))),
  cnt as (select t.data->>'doneBy' id, count(*) n from public.docs t where t.coll = 'co/gd/tasks' and t.data->>'kind' = 'clean' and t.data->>'st' = 'done' and left(t.data->>'date', 7) = left(p_day, 7) and t.data->>'date' < p_day group by 1),
  ab as (select plan.i, row_number() over (order by plan.i) ra from plan where (select on_ from live) and plan.sid is not null and plan.sid not in (select id from pres) and plan.i not in (select i from dn)),
  fr as (select pres.id, row_number() over (order by coalesce(cnt.n, 0), pres.k) rf from pres left join cnt on cnt.id = pres.id where pres.id not in (select sid from plan where sid is not null))
  select plan.i, plan.job, coalesce(dn.data->>'doneBy', dn.data->'to'->>0, fr.id, plan.sid), coalesce(dn.data->>'doneTs', '')
  from plan left join ab on ab.i = plan.i left join fr on fr.rf = ab.ra left join dn on dn.i = plan.i
  where coalesce(dn.data->>'doneBy', fr.id, plan.sid) is not null and p_day >= '2026-12-29'
  union all select * from public._sl_clean_old(p_day) where p_day < '2026-12-29'
  order by 1 $$;
-- ideas everybody sees, and what was said only to Vasanth. Asked for when the screen is opened, not every 15 seconds
create or replace function public._sl_board(p_co text, p_sid text, p_own boolean) returns jsonb language sql stable security definer set search_path = public as $$
  with b as (select * from public._sl_list('co/ccf/ideas')), v as (select * from public._sl_list('co/' || p_co || '/voice') where p_own or data->>'by' = p_sid)
  select jsonb_build_object('ok', true,
   'ideas', coalesce((select jsonb_agg(z order by z->>'ts' desc) from (select jsonb_build_object('id', b.id, 'title', data->>'title', 'text', coalesce(data->>'text', ''), 'by', data->>'by', 'ts', data->>'ts', 'st', coalesce(data->>'st', 'new'), 'okNote', coalesce(data->>'okNote', ''), 'imgs', case when jsonb_typeof(data->'imgs') = 'array' then jsonb_array_length(data->'imgs') else 0 end,
        'likes', coalesce((select jsonb_agg(l.data->>'by') from b l where l.data->>'kind' = 'like' and l.data->>'idea' = b.id), '[]'),
        'notes', coalesce((select jsonb_agg(jsonb_build_object('by', c.data->>'by', 'text', coalesce(c.data->>'text', ''), 'ts', c.data->>'ts', 'img', coalesce(c.data->>'img', '') <> '') order by c.data->>'ts') from b c where c.data->>'kind' = 'c' and c.data->>'idea' = b.id), '[]')) z
      from b where data->>'kind' = 'idea' and data->>'co' = p_co order by data->>'ts' desc limit 60) q), '[]'),
   'voice', coalesce((select jsonb_agg(z order by z->>'ts' desc) from (select data - 'photo' - case when data->>'anon' = 'true' then 'by' else 'photo' end || jsonb_build_object('id', id, 'img', coalesce(data->>'photo', '') <> '') z from v order by data->>'ts' desc limit case when p_own then 60 else 12 end) q), '[]')) $$;

-- one tap of the clock, in the same places and the same order as staff_clock() in setup-staff-apps.sql (which must be run before this script)
create or replace function public._sl_clock(p_co text, p_sid text, p_id text, p_type text, p_dev timestamptz) returns jsonb language plpgsql security definer set search_path = public as $$
declare t timestamptz := least(coalesce(p_dev, now()), now()); d text; at text; ev jsonb; l text; ref text; old jsonb; late boolean;
begin
  if p_id !~ '^[a-z0-9]{10,40}$' or coalesce(p_type, '') not in ('in', 'lunch', 'back', 'brk', 'brkback', 'out') then return '{"ok":false,"error":"type"}'; end if;
  if t < now() - interval '3 days' then return '{"ok":false,"error":"old"}'; end if;
  late := t < now() - interval '3 minutes'; if not late then t := now(); end if;                             -- an older tap was made without signal and keeps its time
  d := to_char(t at time zone 'Asia/Colombo', 'YYYY-MM-DD'); at := public._sl_iso(t); ref := 'co/ccf/presence/' || p_sid || '~' || d;
  perform pg_advisory_xact_lock(hashtextextended('staff_clock|' || p_co || '|' || p_sid, 0));
  ev := public._clock_taps(p_co, p_sid, d);
  if exists (select 1 from jsonb_array_elements(ev) e where e->>'id' = p_id) or exists (select 1 from public.docs where path in ('co/gd/att/' || p_id, 'co/gd/attvoid/' || p_id)) then return '{"ok":true}'; end if;
  select e->>'type' into l from jsonb_array_elements(ev) e where e->>'ts' <= at order by e->>'ts' desc limit 1;
  if l is not distinct from p_type or (p_type = 'in' and l is not null) then return '{"ok":true}'; end if;   -- already so, for example from the studio computer
  if not public._clock_ok(l, p_type) then return '{"ok":false,"error":"state"}'; end if;
  if p_co = 'gd' then
    insert into public.docs(path, coll, ts, updated_at, data) values ('co/gd/att/' || p_id, 'co/gd/att', at, now(), jsonb_build_object('sid', p_sid, 'type', p_type, 'ts', at, 'by', p_sid, 'src', 'stafflink'));
  else
    insert into public.docs(path, coll, updated_at, data) values (ref, 'co/ccf/presence', now(), jsonb_build_object('sid', p_sid, 'date', d)) on conflict (path) do nothing;
    select data into old from public.docs where path = ref for update;
    old := old || jsonb_build_object('last', at, 'ev', (select jsonb_agg(e order by e->>'ts') from (select e from jsonb_array_elements(public._clock_raw(old)) e
      union all select jsonb_build_object('t', p_type, 'ts', at, 'id', p_id, 'src', 'stafflink') || case when late then jsonb_build_object('srvTs', public._sl_iso(now())) else '{}' end) q));
    if p_type in ('in', 'out') then old := old || jsonb_build_object(p_type, at); end if;
    update public.docs set data = old, updated_at = now() where path = ref;
    if late then insert into public.activity_log(ts, co, who, device, action, detail) values (now(), 'ccf', p_sid, 'server', 'clock', p_sid || ' · ' || p_type || ' at ' || to_char(t at time zone 'Asia/Colombo', 'DD Mon HH24:MI') || ' reached the server late (the phone was offline)'); end if;
  end if;
  return jsonb_build_object('ok', true, 'saved', true);
end $$;
-- metres between two places
create or replace function public._sl_far(a1 float, o1 float, a2 float, o2 float) returns int language sql immutable set search_path = pg_catalog as $$
  select round(12742000 * asin(least(1, sqrt(sin(radians(a2 - a1) / 2) ^ 2 + cos(radians(a1)) * cos(radians(a2)) * sin(radians(o2 - o1) / 2) ^ 2))))::int $$;

-- the name of a person of either company, for "uploaded by" and "confirmed by" (the accountant works for both)
create or replace function public._sl_who(p_id text) returns text language sql stable security definer set search_path = public as $$
  select case when p_id in ('vasanth', 'owner') then 'Vasanth' else coalesce((select name from public._sl_people('ccf') where id = p_id), (select name from public._sl_people('gd') where id = p_id), '') end $$;
-- Photos uploaded from the management app (photo-up.js): Candid Cine Frame only, when the owner has ticked "Photo uploads" and this person may upload. The list of the owner's ticks is in setup-office-google.sql, which may not be there yet.
create or replace function public._sl_upmay(p_sid text, p_own boolean) returns boolean language plpgsql stable security definer set search_path = public as $$
declare r boolean := false;
begin
  if not coalesce((select data->>'photoUp' = 'true' from public.docs where path = 'co/ccf/cfg/settings'), false) then return false; end if; if p_own then return true; end if;
  if to_regclass('public.office_people') is null then return false; end if;
  execute 'select exists (select 1 from public.office_people where co = ''ccf'' and sid = $1 and uploads)' into r using p_sid; return r;
end $$;
-- what waits for Confirm, and what was confirmed in the last 7 days; the job's number and couple, never a phone number or money. send = the link for the customer (their gallery for choosing, the Drive folder for finished photos)
create or replace function public._sl_ups(p_sid text, p_own boolean) returns jsonb language sql stable security definer set search_path = public as $$
  select case when public._sl_upmay(p_sid, p_own) then coalesce((select jsonb_agg(jsonb_build_object('id', j.id || '~' || e.key, 'no', coalesce(j.data->>'no', ''), 'name', coalesce(nullif(j.data->>'client', ''), j.data->>'title', ''), 'kind', e.key, 'n', coalesce(u->>'n', '0'),
      'drive', case when u->>'link' ~ '^https://' then u->>'link' else '' end, 'send', case when e.key = 'choose' then case when u->>'gal' ~ '^https://' then u->>'gal' else '' end when u->>'link' ~ '^https://' then u->>'link' else '' end,
      'st', u->>'st', 'ts', u->>'ts', 'by', public._sl_who(u->>'by')) || case when u->>'st' = 'ok' then jsonb_build_object('okBy', public._sl_who(u->>'okBy'), 'okTs', u->>'okTs') else '{}' end order by u->>'st' = 'ok', coalesce(u->>'okTs', u->>'ts') desc)
    from public._sl_list('co/ccf/jobs') j, jsonb_each(case when jsonb_typeof(j.data->'ups') = 'object' then j.data->'ups' else '{}' end) e, lateral (select e.value u) z
    where e.key in ('choose', 'finished') and jsonb_typeof(u) = 'object' and coalesce(j.data->>'status', '') <> 'cancelled' and (u->>'st' = 'check' or (u->>'st' = 'ok' and u->>'okTs' > public._sl_iso(now() - interval '7 days')))), '[]') end $$;
-- Customer feedback of GLO DIGITAL (feedback.html, setup-feedback.sql), only for Vasanth: the newest 60, with the bill, who served, and the thank-you discount that belongs to it.
-- care = what Vasanth did about it (a message, a call, or nothing needed), said = what the customer answered. The customer's name and number leave the server only in Vasanth's own view.
create or replace function public._sl_fb() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(z order by z->>'ts' desc), '[]') from (select jsonb_strip_nulls(jsonb_build_object('id', f.id, 'no', coalesce(f.data->>'no', o.data->>'no', ''), 'stars', case when f.data->>'stars' ~ '^[1-5]$' then (f.data->>'stars')::int else 0 end,
      'tags', case when jsonb_typeof(f.data->'tags') = 'array' then f.data->'tags' else '[]' end, 'comment', coalesce(f.data->>'comment', ''), 'ts', f.data->>'ts',
      'name', coalesce(nullif(o.data->>'name', ''), f.data->>'name', ''), 'phone', coalesce(nullif(o.data->>'phone', ''), f.data->>'phone', ''), 'noWa', case when o.data->>'noWa' = 'true' then true end,
      'item', coalesce((select string_agg((l->>'name') || case when coalesce(l->>'qty', '1') <> '1' then ' × ' || (l->>'qty') else '' end, ', ') from jsonb_array_elements(case when jsonb_typeof(o.data->'lines') = 'array' then o.data->'lines' else '[]' end) l), ''),
      'by', coalesce(f.data->>'by', ''), 'who', coalesce(o.data->>'assignee', f.data->>'assignee', ''), 'got', o.data->>'deliveredTs',
      'vch', case when c.data->'voucher'->>'from' = coalesce(f.data->>'no', o.data->>'no') then jsonb_build_object('pct', c.data->'voucher'->'pct', 'cap', c.data->'voucher'->'cap', 'until', c.data->'voucher'->>'until', 'used', coalesce(c.data->'voucher'->>'used', '') = 'true') end,
      'care', f.data->'care', 'said', f.data->>'said')) z
    from public._sl_list('co/gd/feedback') f left join public.docs o on o.path = 'co/gd/orders/' || f.id
      left join public.docs c on c.path = 'co/gd/customers/' || nullif(regexp_replace(coalesce(nullif(o.data->>'phone', ''), f.data->>'phone', ''), '\D', '', 'g'), '')
    order by f.data->>'ts' desc limit 60) q $$;
create or replace function public._sl_view(p_co text, p_sid text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me record; own boolean; cid text; today text := public._sl_day(now()); r jsonb;
begin
  select * into me from public._sl_people(p_co) where id = p_sid; own := me.role = 'owner'; cid := public._sl_cid(p_co, p_sid);
  with w as (select * from public._sl_jobs(p_co)), sh as (select * from public._sl_shoots(p_co)),
  g as (select * from public._sl_list('co/gd/handover') where p_co = 'gd' and (data->>'st' = 'asked' or data->>'ts' > public._sl_iso(now() - interval '2 days'))),
  mc as (select 'all~' || p_co ch union select 'all~apps' where public._sl_apps() union select public._sl_dm(cid, public._sl_cid(p_co, p.id)) from public._sl_people(p_co) p where p.id <> p_sid),
  ch as (select substr(c.path, 13) id, c.* from public.link_chat c join mc on mc.ch = c.ch where exists (select 1 from public.docs d where d.path = c.path)),
  pc as (select id, data->>'v' v from public._sl_list('co/' || p_co || '/avatar') where data->>'v' <> ''),
  rq as (select * from public._sl_list('co/' || p_co || '/leaveask') where case when own then data->>'st' = 'wait' else data->>'sid' = p_sid and (data->>'st' = 'wait' or (data->>'st' in ('yes', 'no') and data->'days'->>-1 >= today)) end),
  so as (select * from public._sl_list('co/' || p_co || '/sos') where data->>'st' = 'on' and case when own then data->>'seen' = '' else data->>'sid' = p_sid and data->>'ts' > public._sl_iso(now() - interval '12 hours') end)
  select jsonb_build_object('ok', true, 'now', public._sl_iso(now()), 'co', p_co, 'me', jsonb_build_object('id', p_sid, 'cid', cid, 'name', me.name, 'role', me.role, 'owner', own), 'boss', 'vasanth',
   'people', (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role, 'pic', coalesce(pc.v, '')) order by p.n) from public._sl_people(p_co) p left join pc on pc.id = p.id),
   'bossPhone', coalesce((select data->>'bossPhone' from public.docs where path = 'co/' || p_co || '/cfg/stafflink'), ''),
   'off', public._sl_off(p_co),
   'hol', coalesce((select jsonb_object_agg(e.key, e.value) from public._sl_list('co/gd/holidays') h, jsonb_each(case when jsonb_typeof(h.data->'days') = 'object' then h.data->'days' else '{}' end) e where h.id >= left(today, 7)), '{}'),
   'reply', true,
   'limit', case when p_co = 'gd' then coalesce((select (data->>'leaveLimit')::numeric from public.docs where path = 'co/gd/cfg/settings'), 5) else 0 end,
   'work', coalesce((select jsonb_agg(to_jsonb(w) order by due) from w where who = p_sid or (own and due < public._sl_iso(now() + interval '45 days'))), '[]'),
   'gives', coalesce((select jsonb_agg(g.data || jsonb_build_object('id', g.id, 'name', w.name, 'item', w.item, 'due', w.due)) from g join w on w.id = g.data->>'job' where own or p_sid in (g.data->>'from', g.data->>'to')), '[]'),
   'shoots', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'kind', kind, 'venue', venue, 'day', day, 'time', tm, 'crew', crew) order by day, tm) from sh where own or crew ? p_sid), '[]'),
   'reqs', coalesce((select jsonb_agg(rq.data || jsonb_build_object('id', rq.id,
      'clash', case when own then coalesce((select jsonb_agg(p.name || ', ' || d) from jsonb_array_elements_text(rq.data->'days') d, jsonb_array_elements_text(coalesce(public._sl_off(p_co)->d, '[]')) o join public._sl_people(p_co) p on p.id = o where o <> rq.data->>'sid'), '[]') else '[]' end,
      'work', coalesce((select jsonb_agg(x || case when p_co = 'ccf' then coalesce((select jsonb_build_object('name', name, 'item', kind, 'due', day, 'st', 'none', 'now', x->>'to') from sh where sh.id = x->>'job'), '{}')
         else coalesce((select jsonb_build_object('name', w.name, 'item', w.item, 'due', w.due, 'st', case when w.who <> rq.data->>'sid' then 'yes' when l.st in ('asked', 'no') then l.st else 'none' end, 'now', case when w.who <> rq.data->>'sid' then w.who else coalesce(l.t, '') end)
           from w left join lateral (select data->>'st' st, data->>'to' t from public._sl_list('co/gd/handover') where data->>'job' = w.id order by data->>'ts' desc limit 1) l on true where w.id = x->>'job'), '{}') end)
         from jsonb_array_elements(rq.data->'work') x where p_co = 'ccf' or exists (select 1 from w where w.id = x->>'job')), '[]')) order by rq.data->>'ts' desc) from rq), '[]'),
   'sos', coalesce((select jsonb_agg(so.data || jsonb_build_object('id', so.id) || case when own then jsonb_build_object('work', coalesce((select jsonb_agg(z) from (
      select jsonb_build_object('id', w.id, 'name', w.name, 'item', w.item, 'due', w.due) z from w where w.who = so.data->>'sid' and public._sl_day(w.due::timestamptz) <= today
      union all select jsonb_build_object('id', sh.id, 'shoot', 1, 'name', sh.name, 'item', sh.kind) from sh where sh.day = today and sh.crew ? (so.data->>'sid')) q), '[]')) else '{}' end order by so.data->>'ts' desc) from so), '[]'),
   'chat', coalesce((select jsonb_agg(c.x || jsonb_build_object('id', c.id, 'ch', c.ch, 'from', c.sender, 'text', c.body, 'ts', c.ts) order by c.ts) from (select * from ch order by ts desc limit 300) c), '[]'),
   'apps', case when public._sl_apps() then (select jsonb_object_agg(case when p.role = 'owner' then 'vasanth' else p.id end, p.name) from (values ('gd'), ('ccf')) c(k), lateral public._sl_people(c.k) p) end,   -- names of both companies for the chat App improvements
   'reads', coalesce((select data->'ch' from public.docs where path = 'co/ccf/reads/' || cid), '{}'),
   'seen', coalesce((select jsonb_object_agg(k, v) from (select e.key k, max(e.value #>> '{}') v from public._sl_people(p_co) p join public.docs d on d.path = 'co/ccf/reads/' || public._sl_cid(p_co, p.id), jsonb_each(case when jsonb_typeof(d.data->'ch') = 'object' then d.data->'ch' else '{}' end) e
      where p.id <> p_sid and e.key like 'dm~%' and cid = any(string_to_array(e.key, '~')) group by 1) s), '{}'),
   'clean', case when p_co = 'gd' then coalesce((select jsonb_agg(to_jsonb(c)) from public._sl_clean(today) c), '[]') end,
   'clean2', case when p_co = 'gd' then coalesce((select jsonb_agg(to_jsonb(c)) from public._sl_clean(to_char(today::date + 1, 'YYYY-MM-DD')) c), '[]') end,
   'stories', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'by', data->>'by', 'text', coalesce(data->>'text', ''), 'img', data->'img', 'ts', data->>'ts', 'seen', case when data->>'by' = p_sid then data->'seen' else case when data->'seen' ? p_sid then to_jsonb(array[p_sid]) else '[]' end end) order by data->>'ts')
      from public._sl_list('co/' || p_co || '/story') where data->>'ts' > public._sl_iso(now() - interval '24 hours') and data->>'by' in (select id from public._sl_people(p_co))), '[]'),
   'info', coalesce((select case when jsonb_typeof(data->'info') = 'array' then data->'info' end from public.docs where path = 'co/' || p_co || '/cfg/stafflink'), '[]'),
   'notices', coalesce((select case when jsonb_typeof(data->'notices') = 'array' then data->'notices' end from public.docs where path = case p_co when 'ccf' then 'co/ccf/cfg/settings' else 'co/gd/cfg/stafflink' end), '[]'),   -- CCF: the same notices as on CCF Home
   'taps', public._clock_out(public._clock_taps(p_co, p_sid, today)),
   'lateAt', case when p_co = 'ccf' then coalesce((select data->>'graceTime' from public.docs where path = 'co/ccf/cfg/settings'), '09:10') else (   -- the same rule as dayHours() and lateMins() in app.js: 10 minutes after the start
      select to_char((case when extract(isodow from today::date) = 7 or exists (select 1 from public.docs h where h.path = 'co/gd/holidays/' || left(today, 7) and (h.data->'types'->today ? 'poya' or h.data->'days'->>today ~* 'poya')) then coalesce(data->'payRules'->>'hStart', '10:00') else coalesce(data->>'startTime', '09:00') end)::time + interval '10 minutes', 'HH24:MI')
      from (select coalesce((select data from public.docs where path = 'co/gd/cfg/settings'), '{}') as data) c) end,
   'push', (select pub from public.link_keys where id = 1),
   'ups', case when p_co = 'ccf' then public._sl_ups(p_sid, own) end,
   'fb', case when own and p_co = 'gd' then public._sl_fb() end,
   'studio', exists (select 1 from public.docs where path = 'co/' || p_co || '/cfg/stafflink' and data ? 'place'),
   'here', case when own then (select coalesce(jsonb_agg(jsonb_build_object('sid', p.id, 'taps', public._clock_out(public._clock_taps(p_co, p.id, today))) order by p.n), '[]') from public._sl_people(p_co) p where p.role <> 'owner' and (p.role <> 'freelancer' or jsonb_array_length(public._clock_taps(p_co, p.id, today)) > 0)) end,
   'places', case when own then (select coalesce(jsonb_agg((data - 'lat' - 'lng' - 'acc') || jsonb_build_object('id', id) order by data->>'ts'), '[]') from public._sl_list('co/' || p_co || '/clockplace')
      where data->>'type' = 'in' and not data ? 'ok' and data->>'where' is distinct from 'shoot' and (data->>'where' = 'other' or (data->>'dist')::int > 300) and data->>'ts' > public._sl_iso(now() - interval '7 days')) end,
   'phones', case when own then (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'sid', sid, 'ts', public._sl_iso(made_at), 'seen', public._sl_iso(seen_at)) order by made_at), '[]') from public.link_phones where co = p_co and not off) end) into r;
  return r;
end $$;

-- The one door. Answers {ok:true, ...} or {ok:false, error}. Errors a person meets: code, wrong, locked, none, phone (switched off), pin (type the PIN again), gone (already answered), ver (someone saved in between).
create or replace function public.staff_link(p_token text, p_act text, p_arg jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public, extensions as $$
<<here>>
declare a jsonb := coalesce(p_arg, '{}'); ph public.link_phones; c public.link_codes; v text; t text; co text; me record; own boolean; cid text; d jsonb; x jsonb; o record; i int; ds text[]; aid text := coalesce(p_arg->>'id', ''); nowt text := public._sl_iso(now()); today text := public._sl_day(now()); ta boolean; pth text; m text; txt text;
  ok constant jsonb := '{"ok":true}'; gone constant jsonb := '{"ok":false,"error":"gone"}';
begin
  if length(a::text) > 3000000 then return '{"ok":false,"error":"big"}'; end if;
  if p_act = 'join' then
    perform pg_advisory_xact_lock(hashtextextended('staff_link|join', 0));
    delete from public.link_tries where at < now() - interval '1 hour'; delete from public.link_codes where until < now();
    if (select count(*) from public.link_tries) >= 30 then return '{"ok":false,"error":"locked"}'; end if;   -- guessing 8 numbers is hopeless at 30 wrong tries an hour
    delete from public.link_codes where code_hash = public._sl_hash('code|' || regexp_replace(coalesce(a->>'code', ''), '\D', '', 'g')) returning * into c;
    if c.sid is null or public._pin_person(c.co, c.sid) is null then insert into public.link_tries default values; return '{"ok":false,"error":"code"}'; end if;
    t := encode(gen_random_bytes(32), 'hex');
    insert into public.link_phones(token_hash, co, sid, lang) values (public._sl_hash(t), c.co, c.sid, case when a->>'lang' = 'ta' then 'ta' else 'en' end);
    insert into public.activity_log(ts, co, who, device, action, detail) values (now(), c.co, c.sid, 'server', 'staff link', c.sid || ' · new phone joined');
    return jsonb_build_object('ok', true, 'token', t, 'who', (select jsonb_build_object('co', c.co, 'name', name, 'owner', role = 'owner') from public._sl_people(c.co) where id = c.sid));
  end if;
  select * into ph from public.link_phones where token_hash = public._sl_hash(coalesce(p_token, '')) and not off;
  if ph.id is null then return '{"ok":false,"error":"phone"}'; end if;
  select * into me from public._sl_people(ph.co) where id = ph.sid;
  if me.id is null then return '{"ok":false,"error":"phone"}'; end if;                                   -- left the studio
  if p_act = 'pin' then
    v := public._pin_try(ph.co, ph.sid, a->>'pin'); if v <> 'ok' then return jsonb_build_object('ok', false, 'error', v); end if;
    select must_change::text into t from public.staff_pins s where s.co = ph.co and s.sid = ph.sid;
    if t <> 'true' then update public.link_phones set pin_at = now(), seen_at = now() where id = ph.id; end if;
    return jsonb_build_object('ok', true, 'must_change', t = 'true');
  elsif p_act = 'newpin' then
    if coalesce(a->>'new', '') !~ '^[0-9]{4,8}$' then return '{"ok":false,"error":"format"}'; end if;
    v := public._pin_try(ph.co, ph.sid, a->>'pin'); if v <> 'ok' then return jsonb_build_object('ok', false, 'error', v); end if;
    if a->>'new' = a->>'pin' then return '{"ok":false,"error":"same"}'; end if;
    update public.staff_pins s set pin_hash = crypt(a->>'new', gen_salt('bf')), must_change = false, fails = 0, locked_until = null, updated_at = now() where s.co = ph.co and s.sid = ph.sid;
    insert into public.activity_log(ts, co, who, device, action, detail) values (now(), ph.co, ph.sid, 'server', 'changed PIN', ph.sid || ' · on the staff link');
    return ok;
  end if;
  if ph.pin_at is null or ph.pin_at < now() - interval '18 hours' or exists (select 1 from public.staff_pins s where s.co = ph.co and s.sid = ph.sid and s.must_change) then return '{"ok":false,"error":"pin"}'; end if;
  update public.link_phones set seen_at = now(), lang = case when a->>'lang' in ('ta', 'en') then a->>'lang' else lang end where id = ph.id;
  own := me.role = 'owner'; co := ph.co; ta := a->>'lang' = 'ta';
  if own and a->>'co' in ('gd', 'ccf') and a->>'co' <> co then                                            -- only Vasanth sees both companies, one at a time
    co := a->>'co'; select * into me from public._sl_people(co) where role = 'owner' limit 1; if me.id is null then return '{"ok":false,"error":"who"}'; end if; end if;
  cid := public._sl_cid(co, me.id);
  if p_act = 'load' then perform public._sl_chat(); return public._sl_view(co, me.id); end if;
  if p_act = 'alerts' then                                                                                  -- this phone wants alerts, or no longer
    if coalesce(a->>'endpoint', '') = '' then delete from public.link_push where phone = ph.id; return ok; end if;
    if length(a->>'endpoint') > 1000 or a->>'endpoint' !~ '^https://([a-z0-9-]+[.])*(googleapis[.]com|push[.]apple[.]com|push[.]services[.]mozilla[.]com|notify[.]windows[.]com)/' or coalesce(a->>'p256dh', '') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(a->>'auth', '') !~ '^[A-Za-z0-9_-]{22}$' then return '{"ok":false,"error":"sub"}'; end if;
    delete from public.link_push where endpoint = a->>'endpoint' and phone <> ph.id;
    insert into public.link_push(phone, endpoint, p256dh, auth) values (ph.id, a->>'endpoint', a->>'p256dh', a->>'auth') on conflict (phone) do update set endpoint = excluded.endpoint, p256dh = excluded.p256dh, auth = excluded.auth, at = now(); return ok;
  end if;
  if p_act = 'board' then return public._sl_board(co, me.id, own); end if;
  if p_act = 'media' then                                                                                   -- one photo, sound or file, only if this person may see where it belongs
    v := coalesce(a->>'mid', ''); t := a->>'kind'; if v !~ '^[A-Za-z0-9_~.-]{1,200}$' then return gone; end if;
    if t = 'chat' then
      select data into d from public.docs where path = 'co/ccf/chat/' || v; if d is null or not public._sl_mine(d->>'ch', co, me.id) then return gone; end if;
      txt := case when d ? 'file' then (select data->>'data' from public.docs where path = 'co/' || co || '/linkfile/' || (d->'file'->>'doc') or (d->>'ch' = 'all~apps' and path in ('co/gd/linkfile/' || (d->'file'->>'doc'), 'co/ccf/linkfile/' || (d->'file'->>'doc'))) limit 1) else coalesce(nullif(d->>'img', ''), d->>'aud') end;
    elsif t = 'story' then select f.data->>'data' into txt from public.docs s join public.docs f on f.path = 'co/' || co || '/linkfile/' || v where s.path = 'co/' || co || '/story/' || v and s.data->>'ts' > public._sl_iso(now() - interval '24 hours');
    elsif t = 'pic' then select data->>'img' into txt from public.docs where path = 'co/' || co || '/avatar/' || v and v in (select id from public._sl_people(co));
    elsif t = 'idea' then select data->'imgs'->>(case when a->>'n' ~ '^[0-9]$' then (a->>'n')::int else 0 end) into txt from public.docs where path = 'co/ccf/ideas/' || v and data->>'co' = co;
    elsif t = 'voice' then select data->>'photo' into txt from public.docs where path = 'co/' || co || '/voice/' || v and (own or data->>'by' = me.id); end if;
    if coalesce(txt, '') = '' then return gone; end if; return jsonb_build_object('ok', true, 'data', txt);
  end if;
  if p_act in ('leave', 'unleave', 'give', 'ungive', 'answer', 'sos', 'soslate', 'sosoff', 'say', 'unsay', 'decide', 'seen', 'phoneoff', 'idea', 'like', 'comment', 'voice', 'mood', 'clean', 'pic', 'story', 'unstory', 'info', 'clock') and aid !~ '^[A-Za-z0-9_-]{6,60}$' then return '{"ok":false,"error":"id"}'; end if;
  perform pg_advisory_xact_lock(hashtextextended('staff_link|' || co, 0));                                 -- two people at the same moment

  if p_act = 'say' then
    t := a->>'ch';
    if not public._sl_mine(t, co, me.id) then return '{"ok":false,"error":"ch"}'; end if; x := case when (a->>'imp')::boolean and t <> 'all~apps' then '{"imp":true}' else '{}' end;
    if a ? 'img' then x := x || jsonb_build_object('img', public._sl_data(a->>'img', 'img', 700000));
    elsif a ? 'aud' then if not (t like 'dm~%' and 'vasanth' = any(string_to_array(t, '~'))) then return '{"ok":false,"error":"ch"}'; end if;   -- voice messages only with Vasanth, as in the management app
      x := x || jsonb_build_object('aud', public._sl_data(a->>'aud', 'aud', 1100000), 'secs', least(60, greatest(1, coalesce((a->>'secs')::numeric, 1))));
    elsif a ? 'file' then txt := left(regexp_replace(coalesce(a->'file'->>'name', ''), '[^[:alnum:][:space:]._()ஂ-௺-]', '_', 'g'), 100);
      if lower(txt) !~ '\.(pdf|docx?|xlsx?|pptx?|csv|txt|zip)$' or public._sl_data(a->'file'->>'data', 'file', 2900000) is null then return '{"ok":false,"error":"file"}'; end if;
      x := x || jsonb_build_object('file', jsonb_build_object('name', txt, 'size', (length(a->'file'->>'data') - 37) * 3 / 4, 'doc', aid)); end if;
    if x->'img' = 'null' or x->'aud' = 'null' then return '{"ok":false,"error":"file"}'; end if;
    txt := coalesce(nullif(trim(a->>'text'), ''), case when x ? 'file' then '📎 ' || txt end, ''); if txt = '' and not (x ? 'img' or x ? 'aud') then return '{"ok":false,"error":"ch"}'; end if;
    if x ? 'file' then delete from public.docs f where f.coll = 'co/' || co || '/linkfile' and f.updated_at < now() - interval '2 days'      -- files whose message or story is gone
        and not exists (select 1 from public.docs s where s.path = replace(f.path, '/linkfile/', '/story/')) and not exists (select 1 from public.docs m where m.coll = 'co/ccf/chat' and m.data->'file'->>'doc' = regexp_replace(f.path, '^.*/', ''));
      insert into public.docs(path, coll, updated_at, data) values ('co/' || co || '/linkfile/' || aid, 'co/' || co || '/linkfile', now(), jsonb_build_object('data', a->'file'->>'data', 'by', me.id, 'ts', nowt)) on conflict (path) do nothing; end if;
    -- an answer to one message of the same chat (setup-swipe-reply.sql): the phone names it, the short copy is made here
    x := x || coalesce((select jsonb_build_object('re', jsonb_strip_nulls(jsonb_build_object('id', a->'re'->>'id', 'from', m.data->>'from', 'text', left(regexp_replace(coalesce(m.data->'file'->>'name', m.data->>'text', ''), '\s+', ' ', 'g'), 160),
        'k', case when m.data ? 'file' then 'file' when coalesce(m.data->>'img', '') <> '' then 'photo' when coalesce(m.data->>'aud', '') <> '' then 'voice' end))) from public.docs m where m.path = 'co/ccf/chat/' || (a->'re'->>'id') and m.data->>'ch' = t), '{}');
    perform public._sl_say(t || '~' || aid, t, cid, txt, x); return ok;
  elsif p_act = 'unsay' then                                                                                -- own message within 15 minutes, Vasanth any time: as in the management app
    v := coalesce(a->>'mid', ''); select data into d from public.docs where path = 'co/ccf/chat/' || v; if d is null then return ok; end if;
    if not public._sl_mine(d->>'ch', co, me.id) or not (own or (d->>'from' = cid and d->>'ts' > public._sl_iso(now() - interval '15 minutes'))) then return gone; end if;
    delete from public.docs where path = 'co/ccf/chat/' || v or path = 'co/' || co || '/linkfile/' || (d->'file'->>'doc') or (d->>'ch' = 'all~apps' and path in ('co/gd/linkfile/' || (d->'file'->>'doc'), 'co/ccf/linkfile/' || (d->'file'->>'doc'))); delete from public.link_chat where path = 'co/ccf/chat/' || v; return ok;

  elsif p_act = 'idea' then                                                                                 -- the idea board of the management app (ideas.js)
    if coalesce(trim(a->>'title'), '') = '' then return '{"ok":false,"error":"text"}'; end if; txt := public._sl_data(a->>'img', 'img', 700000);
    insert into public.docs(path, coll, updated_at, data) values ('co/ccf/ideas/' || aid, 'co/ccf/ideas', now(), jsonb_build_object('kind', 'idea', 'title', left(trim(a->>'title'), 140), 'text', left(coalesce(a->>'text', ''), 3000), 'co', co, 'imgs', case when txt is null then '[]'::jsonb else jsonb_build_array(txt) end, 'by', cid, 'ts', nowt, 'st', 'new', 'src', 'staff')) on conflict (path) do nothing; return ok;
  elsif p_act in ('like', 'comment', 'ideast') then
    v := coalesce(a->>'idea', ''); pth := 'co/ccf/ideas/' || v; select data into d from public.docs where path = pth; if d is null or d->>'kind' <> 'idea' or d->>'co' <> co then return gone; end if;
    if p_act = 'like' then if (a->>'on')::boolean then perform public._sl_put('co/ccf/ideas/like~' || v || '~' || cid, jsonb_build_object('kind', 'like', 'idea', v, 'by', cid, 'ts', nowt)); else delete from public.docs where path = 'co/ccf/ideas/like~' || v || '~' || cid; end if;
    elsif p_act = 'comment' then if coalesce(trim(a->>'text'), '') = '' then return '{"ok":false,"error":"text"}'; end if;
      insert into public.docs(path, coll, updated_at, data) values ('co/ccf/ideas/' || aid, 'co/ccf/ideas', now(), jsonb_build_object('kind', 'c', 'idea', v, 'text', left(trim(a->>'text'), 3000), 'img', null, 'by', cid, 'ts', nowt)) on conflict (path) do nothing;
    elsif own and a->>'st' in ('new', 'talk', 'ok', 'done', 'no') then perform public._sl_put(pth, d || jsonb_build_object('st', a->>'st', 'stBy', cid, 'stTs', nowt)); else return '{"ok":false,"error":"owner"}'; end if; return ok;
  elsif p_act in ('voice', 'mood') then                                                                     -- "Your voice" of the management app: only Vasanth reads it
    if p_act = 'voice' and (coalesce(trim(a->>'text'), '') = '' or coalesce(a->>'kind', '') not in ('idea', 'problem', 'help', 'msg')) or p_act = 'mood' and coalesce(a->>'mood', '') !~ '^[1-5]$' then return '{"ok":false,"error":"text"}'; end if;
    v := to_char(date_trunc('week', now() at time zone 'Asia/Colombo'), 'YYYY-MM-DD'); pth := 'co/' || co || '/voice/' || aid; txt := public._sl_data(a->>'img', 'img', 700000); if exists (select 1 from public.docs where path = pth) then return ok; end if;
    if p_act = 'mood' then delete from public.docs where coll = 'co/' || co || '/voice' and data->>'kind' = 'mood' and data->>'by' = me.id and data->>'wk' = v;
      perform public._sl_put(pth, jsonb_build_object('kind', 'mood', 'mood', (a->>'mood')::int, 'note', left(coalesce(a->>'text', ''), 1000), 'talk', coalesce((a->>'talk')::boolean, false), 'wk', v, 'by', me.id, 'ts', nowt));
    else perform public._sl_put(pth, jsonb_build_object('kind', a->>'kind', 'text', left(trim(a->>'text'), 3000), 'sol', '', 'photo', txt, 'anon', coalesce((a->>'anon')::boolean, false), 'by', case when (a->>'anon')::boolean then null else me.id end, 'ts', nowt, 'st', 'open')); end if; return ok;
  elsif p_act = 'clock' then
    d := public._sl_clock(co, me.id, aid, a->>'type', (a->>'ts')::timestamptz);
    if d ? 'saved' and a->>'type' in ('in', 'out') then                                                      -- where: only at clock in and out, only Vasanth can read it
      perform public._sl_put('co/' || co || '/clockplace/' || aid, jsonb_strip_nulls(jsonb_build_object('sid', me.id, 'type', a->>'type', 'ts', a->>'ts', 'where', case when a->>'where' in ('studio', 'shoot', 'other') then a->>'where' end, 'note', nullif(left(trim(a->>'note'), 120), '')))); end if;
    return d - 'saved';
  elsif p_act = 'clockplace' then
    pth := 'co/' || co || '/clockplace/' || coalesce(a->>'tap', ''); select data into d from public.docs where path = pth; if d is null or d->>'sid' <> me.id or d ? 'lat' then return ok; end if;
    if not ((a->>'lat')::float between -90 and 90 and (a->>'lng')::float between -180 and 180) then return gone; end if;
    select data->'place' into x from public.docs where path = 'co/' || co || '/cfg/stafflink';
    perform public._sl_put(pth, jsonb_strip_nulls(d || jsonb_build_object('lat', (a->>'lat')::float, 'lng', (a->>'lng')::float, 'acc', (a->>'acc')::float, 'dist', case when x is not null then greatest(0, public._sl_far((x->>'lat')::float, (x->>'lng')::float, (a->>'lat')::float, (a->>'lng')::float) - coalesce((a->>'acc')::numeric, 0)::int) end))); return ok;
  elsif p_act = 'clean' then
    select * into o from public._sl_clean(today) q where q.i::text = a->>'i'; if co <> 'gd' or o.i is null or (o.sid <> me.id and not own) or a->>'day' <> today then return gone; end if; if o.done <> '' then return ok; end if;
    perform public._sl_put('co/gd/tasks/cl~' || today || '~' || o.i, jsonb_build_object('kind', 'clean', 'title', o.job, 'date', today, 'to', jsonb_build_array(o.sid), 'st', 'done', 'ts', nowt, 'doneTs', nowt, 'doneBy', o.sid, 'photo', public._sl_data(a->>'img', 'img', 700000))); return ok;
  elsif p_act = 'pic' then
    txt := public._sl_data(a->>'img', 'img', 90000); if a ? 'img' and a->>'img' <> '' and txt is null then return '{"ok":false,"error":"file"}'; end if;
    perform public._sl_put('co/' || co || '/avatar/' || me.id, jsonb_build_object('img', coalesce(txt, ''), 'v', case when txt is null then '' else left(md5(txt), 8) end, 'ts', nowt)); return ok;
  elsif p_act = 'story' then                                                                                -- seen by the own company for 24 hours
    txt := public._sl_data(a->>'img', 'img', 700000); if txt is null and coalesce(trim(a->>'text'), '') = '' then return '{"ok":false,"error":"text"}'; end if; pth := 'co/' || co || '/story/' || aid; if exists (select 1 from public.docs where path = pth) then return ok; end if;
    delete from public.docs f using public.docs s where s.coll = 'co/' || co || '/story' and s.data->>'ts' < public._sl_iso(now() - interval '24 hours') and f.path in (s.path, 'co/' || co || '/linkfile/' || regexp_replace(s.path, '^.*/', ''));
    if (select count(*) from public._sl_list('co/' || co || '/story') where data->>'by' = me.id) >= 10 then return '{"ok":false,"error":"many"}'; end if;
    if txt is not null then perform public._sl_put('co/' || co || '/linkfile/' || aid, jsonb_build_object('data', txt, 'by', me.id, 'ts', nowt)); end if;
    perform public._sl_put(pth, jsonb_build_object('by', me.id, 'text', left(coalesce(trim(a->>'text'), ''), 300), 'img', txt is not null, 'ts', nowt, 'seen', '[]'::jsonb)); return ok;
  elsif p_act = 'storyseen' then update public.docs set data = jsonb_set(data, '{seen}', data->'seen' || to_jsonb(me.id)), updated_at = now() where path = 'co/' || co || '/story/' || coalesce(a->>'sid', '') and data->>'by' <> me.id and not data->'seen' ? me.id; return ok;
  elsif p_act = 'unstory' then select data into d from public.docs where path = 'co/' || co || '/story/' || coalesce(a->>'sid', ''); if d is null then return ok; end if; if d->>'by' <> me.id and not own then return gone; end if;
    delete from public.docs where path in ('co/' || co || '/story/' || (a->>'sid'), 'co/' || co || '/linkfile/' || (a->>'sid')); return ok;
  elsif p_act = 'read' then
    t := a->>'ch'; if t is null or not (t = 'all~' || co or (t = 'all~apps' and public._sl_apps()) or (t like 'dm~%' and cid = any(string_to_array(t, '~')))) then return '{"ok":false,"error":"ch"}'; end if;
    insert into public.docs(path, coll, updated_at, data) values ('co/ccf/reads/' || cid, 'co/ccf/reads', now(), '{"ch":{}}') on conflict (path) do nothing;
    update public.docs set updated_at = now(), data = data || jsonb_build_object('ch', coalesce(data->'ch', '{}') || jsonb_build_object(t, nowt)) where path = 'co/ccf/reads/' || cid; return ok;

  elsif p_act = 'leave' then
    pth := 'co/' || co || '/leaveask/' || aid; if exists (select 1 from public.docs where path = pth) then return ok; end if;
    select array_agg(distinct q order by q) into ds from jsonb_array_elements_text(case when jsonb_typeof(a->'days') = 'array' then a->'days' else '[]' end) q;
    if ds is null or array_length(ds, 1) > 31 or exists (select 1 from unnest(ds) q where q !~ '^\d{4}-\d{2}-\d{2}$' or q < today or q > public._sl_day(now() + interval '400 days')) then return '{"ok":false,"error":"days"}'; end if;
    select coalesce(jsonb_agg(jsonb_build_object('job', w->>'job', 'to', coalesce((select id from public._sl_people(co) p where p.id = w->>'to' and p.id <> me.id and p.role not in ('owner', 'accountant')), ''))), '[]') into x
      from jsonb_array_elements(case when jsonb_typeof(a->'work') = 'array' then a->'work' else '[]' end) w
      where w->>'job' in (select id from public._sl_jobs(co) j where j.who = me.id union all select id from public._sl_shoots(co) s where s.crew ? me.id);
    perform public._sl_put(pth, jsonb_build_object('sid', me.id, 'days', to_jsonb(ds), 'why', left(coalesce(a->>'why', 'other'), 20), 'note', left(coalesce(a->>'note', ''), 300), 'st', 'wait', 'ts', nowt, 'work', x));
    for o in select w->>'job' job, w->>'to' who from jsonb_array_elements(x) w where co = 'gd' and w->>'to' <> '' loop
      if not exists (select 1 from public._sl_list('co/gd/handover') g where g.data->>'job' = o.job and g.data->>'st' = 'asked') then perform public._sl_give(public._sl_id('h'), o.job, me.id, o.who, ph.lang); end if; end loop;
    perform public._sl_put('co/' || co || '/ownerq/sl-' || aid, jsonb_build_object('title', 'Leave request: ' || me.name || ' ' || array_to_string(ds, ', '), 'detail', 'Answer it on the staff link.', 'kind', 'leave', 'tab', '', 'sub', '', 'by', me.id, 'byName', me.name, 'ts', nowt, 'status', 'open'));
    return ok;
  elsif p_act = 'unleave' then
    pth := 'co/' || co || '/leaveask/' || aid; select data into d from public.docs where path = pth; if d is null or d->>'sid' <> me.id or d->>'st' <> 'wait' then return gone; end if;
    perform public._sl_put(pth, d || '{"st":"off"}'); delete from public.docs where path = 'co/' || co || '/ownerq/sl-' || aid;
    update public.docs set data = data || '{"st":"off"}', updated_at = now() where coll = 'co/gd/handover' and co = 'gd' and data->>'from' = me.id and data->>'st' = 'asked' and data->>'job' in (select w->>'job' from jsonb_array_elements(d->'work') w); return ok;

  elsif p_act = 'give' then
    if co <> 'gd' or not exists (select 1 from public._sl_jobs('gd') j where j.id = a->>'job' and j.who = me.id) then return gone; end if;
    if not exists (select 1 from public._sl_people(co) p where p.id = a->>'to' and p.id <> me.id and p.role not in ('owner', 'accountant')) then return '{"ok":false,"error":"who"}'; end if;
    if not exists (select 1 from public.docs where path = 'co/gd/handover/' || aid) then perform public._sl_give(aid, a->>'job', me.id, a->>'to', ph.lang); end if; return ok;
  elsif p_act = 'ungive' then
    select data into d from public.docs where path = 'co/gd/handover/' || aid; if co <> 'gd' or d is null or d->>'from' <> me.id or d->>'st' <> 'asked' then return gone; end if;
    perform public._sl_put('co/gd/handover/' || aid, d || '{"st":"off"}'); return ok;
  elsif p_act = 'answer' then
    v := case when (a->>'yes')::boolean then 'yes' else 'no' end; select data into d from public.docs where path = 'co/gd/handover/' || aid;
    if co <> 'gd' or d is null or d->>'to' <> me.id then return gone; end if; if d->>'st' = v then return ok; end if; if d->>'st' <> 'asked' then return gone; end if;
    select * into o from public._sl_jobs('gd') j where j.id = d->>'job'; if o.id is null or o.who <> d->>'from' then perform public._sl_put('co/gd/handover/' || aid, d || '{"st":"off"}'); return gone; end if;
    perform public._sl_put('co/gd/handover/' || aid, d || jsonb_build_object('st', v, 'ts2', nowt));
    if v = 'yes' then perform public._sl_assign(o.id, me.id, me.id, 'taken over from ' || coalesce((select name from public._sl_people(co) where id = d->>'from'), d->>'from')); end if;
    perform public._sl_say(aid || 'a', public._sl_dm(me.id, d->>'from'), me.id, o.name || case when v = 'yes' then case when ta then ': நான் எடுக்கிறேன்.' else ': yes, I take it.' end else case when ta then ': என்னால் முடியாது.' else ': sorry, I can’t take it.' end end); return ok;

  elsif p_act = 'sos' then
    pth := 'co/' || co || '/sos/' || aid; if exists (select 1 from public.docs where path = pth) then return ok; end if;
    if coalesce(a->>'kind', '') not in ('sick', 'hurt', 'family', 'late', 'place') then return '{"ok":false,"error":"kind"}'; end if;
    perform public._sl_put(pth, jsonb_build_object('sid', me.id, 'kind', a->>'kind', 'late', '', 'ts', nowt, 'seen', '', 'st', 'on')); txt := left(coalesce(a->>'text', a->>'kind'), 200);
    perform public._sl_say(aid || 's', public._sl_dm('vasanth', cid), cid, '❗ ' || txt, '{"imp":true}');                -- pops up on every open screen of Vasanth, as important messages do today
    perform public._sl_put('co/' || co || '/ownerq/sl-' || aid, jsonb_build_object('title', 'Emergency: ' || me.name || ', ' || txt, 'detail', '', 'kind', 'block', 'tab', '', 'sub', '', 'by', me.id, 'byName', me.name, 'ts', nowt, 'status', 'open')); return ok;
  elsif p_act in ('soslate', 'sosoff') then
    pth := 'co/' || co || '/sos/' || aid; select data into d from public.docs where path = pth; if d is null or d->>'sid' <> me.id then return gone; end if;
    if p_act = 'soslate' then perform public._sl_put(pth, d || jsonb_build_object('late', left(coalesce(a->>'late', ''), 10))); perform public._sl_say(public._sl_id('l'), public._sl_dm('vasanth', cid), cid, left(coalesce(a->>'text', ''), 200));
    elsif d->>'st' <> 'off' then perform public._sl_put(pth, d || '{"st":"off"}'); delete from public.docs where path = 'co/' || co || '/ownerq/sl-' || aid;
      perform public._sl_say(aid || 'o', public._sl_dm('vasanth', cid), cid, case when ta then 'தவறுதலாக அனுப்பினேன். அவசரம் இல்லை.' else 'Sent by mistake. There is no emergency.' end); end if; return ok;

  elsif p_act like 'shoot\_%' then                                                                          -- Shoot mode: the records of CCF Shoot, for the CCF team only
    if co <> 'ccf' then return '{"ok":false,"error":"co"}'; end if;
    if p_act = 'shoot_load' then return jsonb_build_object('ok', true, 'rows', coalesce((select jsonb_agg(jsonb_build_object('coll', split_part(path, '/', 4), 'id', split_part(path, '/', 5), 'data', data, 'ver', public._sl_iso(updated_at) || md5(data::text)))
      from public.docs where path like 'co/ccf/shoot/%' and split_part(path, '/', 4) not in ('access', 'who', 'chat', 'chatreads', 'srcexport', 'meta')), '[]')); end if;
    if coalesce(a->>'coll', '') !~ '^[a-z]{2,20}$' or a->>'coll' in ('access', 'who', 'chat', 'chatreads', 'srcexport', 'meta') or coalesce(a->>'sid', '') !~ '^[A-Za-z0-9_~.-]{1,80}$' then return '{"ok":false,"error":"id"}'; end if;
    pth := 'co/ccf/shoot/' || (a->>'coll') || '/' || (a->>'sid'); select data, public._sl_iso(updated_at) || md5(data::text) into d, v from public.docs where path = pth for update;
    if p_act = 'shoot_get' then return jsonb_build_object('ok', true, 'row', case when d is null then null else jsonb_build_object('coll', a->>'coll', 'id', a->>'sid', 'data', d, 'ver', v) end); end if;
    if p_act = 'shoot_put' then
      if coalesce(v, '') <> coalesce(a->>'ver', '') then return '{"ok":false,"error":"ver"}'; end if;
      if jsonb_typeof(a->'data') = 'null' then delete from public.docs where path = pth; return '{"ok":true,"ver":""}'; end if;
      if jsonb_typeof(a->'data') is distinct from 'object' then return '{"ok":false,"error":"data"}'; end if;
      perform public._sl_put(pth, a->'data'); return (select jsonb_build_object('ok', true, 'ver', public._sl_iso(updated_at) || md5(data::text)) from public.docs where path = pth); end if;
  end if;

  if p_act = 'upok' then                                                                                    -- the uploaded photos were looked at and are right; ts says which upload was looked at
    v := split_part(coalesce(a->>'up', ''), '~', 2); pth := 'co/ccf/jobs/' || split_part(coalesce(a->>'up', ''), '~', 1);
    if co <> 'ccf' or v not in ('choose', 'finished') or not public._sl_upmay(me.id, own) then return gone; end if;
    select data into d from public.docs where path = pth for update; x := d->'ups'->v; if x is null or x->>'ts' is distinct from a->>'ts' then return gone; end if;
    if x->>'st' = 'ok' and x->>'okBy' = cid then return ok; end if; if x->>'st' <> 'check' then return gone; end if;
    x := (x - 'prev') || jsonb_build_object('st', 'ok', 'okBy', cid, 'okTs', nowt, 'log', case when jsonb_typeof(x->'log') = 'array' then x->'log' else '[]' end || jsonb_build_array(jsonb_build_object('a', 'ok', 'by', cid, 'ts', nowt, 'n', x->'n')));
    update public.docs set data = jsonb_set(d, array['ups', v], x), updated_at = now() where path = pth;
    t := 'Job ' || coalesce(d->>'no', '') || ' ' || coalesce(nullif(d->>'client', ''), d->>'title', '') || ', ' || coalesce(x->>'n', '0') || case v when 'choose' then ' photos for choosing' else ' finished photos' end;
    insert into public.activity_log(ts, co, who, device, action, detail) values (now(), 'ccf', cid, 'server', 'confirmed job photos', t || ' · on the staff link');
    if not own then perform public._sl_say(public._sl_id('u'), public._sl_dm('vasanth', cid), cid, '✓ ' || me.name || ' checked and confirmed: ' || t || '. The link can go to the customer.', '{"auto":true}'); end if; return ok;
  end if;

  if not own then return '{"ok":false,"error":"owner"}'; end if;                                            -- from here on only Vasanth
  if p_act = 'decide' then
    pth := 'co/' || co || '/leaveask/' || aid; select data into d from public.docs where path = pth; if d is null or d->>'st' <> 'wait' then return gone; end if;
    v := case when (a->>'yes')::boolean then 'yes' else 'no' end; perform public._sl_put(pth, d || jsonb_build_object('st', v, 'by2', me.id, 'ts2', nowt));
    if v = 'yes' and co = 'gd' then for t in select jsonb_array_elements_text(d->'days') loop perform public.roster_change(left(t, 7), d->>'sid', t, true, nullif(trim((d->>'why') || ' ' || (d->>'note')), '')); end loop;
    elsif v = 'yes' then insert into public.docs(path, coll, updated_at, data) values ('co/ccf/cfg/leave', 'co/ccf/cfg', now(), '{"list":[]}') on conflict (path) do nothing;
      update public.docs set updated_at = now(), data = data || jsonb_build_object('list', coalesce((select jsonb_agg(l) from jsonb_array_elements(coalesce(data->'list', '[]')) l where not (l->>'who' = d->>'sid' and d->'days' ? (l->>'date'))), '[]')
        || (select jsonb_agg(jsonb_build_object('id', aid || '-' || q, 'who', d->>'sid', 'date', q, 'kind', case when d->>'why' = 'sick' then 'sick' else 'leave' end, 'note', trim((d->>'why') || ' ' || (d->>'note')), 'by', me.id, 'ts', nowt)) from jsonb_array_elements_text(d->'days') q)) where path = 'co/ccf/cfg/leave'; end if;
    select lang into t from public.link_phones p where p.co = here.co and p.sid = d->>'sid' and not off order by seen_at desc nulls last limit 1;
    select string_agg(to_char(q::date, 'FMDD/FMMM'), ', ') into m from jsonb_array_elements_text(d->'days') q;
    perform public._sl_say(aid || 'd', public._sl_dm('vasanth', d->>'sid'), 'vasanth', case when t = 'ta' then case when v = 'yes' then 'விடுப்பு ஒப்புதல்: ' else 'விடுப்பு இல்லை: ' end else case when v = 'yes' then 'Leave approved: ' else 'Leave not approved: ' end end || m);
    delete from public.docs where path = 'co/' || co || '/ownerq/sl-' || aid; return ok;
  elsif p_act = 'fbcare' then                                                                               -- customer feedback: what was done about it (how), and what the customer said
    pth := 'co/gd/feedback/' || coalesce(a->>'fb', ''); select data into d from public.docs where path = pth for update; if co <> 'gd' or d is null then return gone; end if;
    if a ? 'how' then if a->>'how' = 'open' then d := d - 'care'; elsif a->>'how' in ('msg', 'call', 'none') then d := d || jsonb_build_object('care', jsonb_build_object('how', a->>'how', 'ts', nowt, 'by', cid)); else return '{"ok":false,"error":"how"}'; end if; end if;
    if a ? 'said' then d := d || jsonb_build_object('said', left(trim(coalesce(a->>'said', '')), 1000)); end if;
    perform public._sl_put(pth, d); return ok;
  elsif p_act = 'placeok' then update public.docs set data = data || jsonb_build_object('ok', nowt), updated_at = now() where path = 'co/' || co || '/clockplace/' || coalesce(a->>'tap', ''); return ok;
  elsif p_act = 'studio' then pth := 'co/' || co || '/cfg/stafflink'; insert into public.docs(path, coll, updated_at, data) values (pth, 'co/' || co || '/cfg', now(), '{}') on conflict (path) do nothing;
    update public.docs set data = data || jsonb_build_object('place', jsonb_build_object('lat', (a->>'lat')::float, 'lng', (a->>'lng')::float)), updated_at = now() where path = pth; return ok;
  elsif p_act = 'voiceans' then
    pth := 'co/' || co || '/voice/' || coalesce(a->>'vid', ''); select data into d from public.docs where path = pth; if d is null then return gone; end if;
    perform public._sl_put(pth, d || jsonb_build_object('seen', coalesce(nullif(d->>'seen', ''), nowt)) || case when coalesce(trim(a->>'text'), '') <> '' then jsonb_build_object('reply', left(trim(a->>'text'), 2000)) else '{}' end); return ok;
  elsif p_act = 'info' then                                                                                 -- kind 'notices' (newest 10) or 'info' (useful details); without text it is taken away
    v := a->>'kind'; if v not in ('notices', 'info') then return gone; end if; pth := case when co = 'ccf' and v = 'notices' then 'co/ccf/cfg/settings' else 'co/' || co || '/cfg/stafflink' end;
    insert into public.docs(path, coll, updated_at, data) values (pth, regexp_replace(pth, '/[^/]+$', ''), now(), '{}') on conflict (path) do nothing;
    select coalesce(jsonb_agg(l order by n), '[]') into x from (select l, n from public.docs, jsonb_array_elements(case when jsonb_typeof(data->v) = 'array' then data->v else '[]' end) with ordinality q(l, n) where path = pth and l->>'id' <> aid) q;
    if coalesce(trim(a->>'text'), '') <> '' then d := jsonb_build_object('id', aid, 'title', left(coalesce(a->>'title', ''), 80), 'text', left(trim(a->>'text'), 2000), 'by', cid, 'byName', me.name, 'ts', nowt); x := case v when 'notices' then jsonb_build_array(d) || x else x || jsonb_build_array(d) end; end if;
    select coalesce(jsonb_agg(l order by n), '[]') into x from jsonb_array_elements(x) with ordinality q(l, n) where n <= case v when 'notices' then 10 else 40 end;
    update public.docs set data = data || jsonb_build_object(v, x), updated_at = now() where path = pth; return ok;
  elsif p_act = 'seen' then
    pth := 'co/' || co || '/sos/' || aid; select data into d from public.docs where path = pth; if d is null then return gone; end if;
    if d->>'seen' = '' then perform public._sl_put(pth, d || jsonb_build_object('seen', nowt)); end if; delete from public.docs where path = 'co/' || co || '/ownerq/sl-' || aid; return ok;
  elsif p_act = 'assign' then
    select * into o from public._sl_jobs(co) j where j.id = a->>'job';
    if o.id is null or not exists (select 1 from public._sl_people(co) p where p.id = a->>'to' and p.role <> 'owner') then return gone; end if; if o.who = a->>'to' then return ok; end if;
    perform public._sl_assign(o.id, a->>'to', me.id, 'given by Vasanth'); update public.docs set data = data || '{"st":"off"}', updated_at = now() where coll = 'co/gd/handover' and data->>'job' = o.id and data->>'st' = 'asked';
    select lang into t from public.link_phones p where p.co = here.co and p.sid = a->>'to' and not off order by seen_at desc nulls last limit 1;
    perform public._sl_say(public._sl_id('g'), public._sl_dm('vasanth', a->>'to'), 'vasanth', case when t = 'ta' then 'இந்த வேலை இப்போது உங்களுக்கு: ' else 'This job is yours now: ' end || o.name || ', ' || o.item); return ok;
  elsif p_act = 'code' then
    if not exists (select 1 from public._sl_people(co) p where p.id = a->>'sid') then return '{"ok":false,"error":"who"}'; end if;
    delete from public.link_codes k where k.co = here.co and k.sid = a->>'sid';
    loop t := lpad(((('x' || encode(gen_random_bytes(6), 'hex'))::bit(48)::bigint) % 100000000)::text, 8, '0'); exit when not exists (select 1 from public.link_codes where code_hash = public._sl_hash('code|' || t)); end loop;
    insert into public.link_codes values (public._sl_hash('code|' || t), co, a->>'sid', now() + interval '24 hours'); return jsonb_build_object('ok', true, 'code', t);
  elsif p_act = 'phoneoff' then update public.link_phones p set off = true where p.id = aid and p.co = here.co; delete from public.link_push where phone = aid and exists (select 1 from public.link_phones p where p.id = aid and p.off); return ok; end if;
  return '{"ok":false,"error":"act"}';
end $$;

-- The very first code is for Vasanth's own phone: made in the management app while signed in as the owner (or by Claude Code with the owner's yes).
create or replace function public.staff_link_code(p_co text, p_sid text) returns text language plpgsql security definer set search_path = public, extensions as $$
declare t text;
begin
  if not public._pin_is_owner() then raise exception 'only the owner' using errcode = '42501'; end if;
  if not exists (select 1 from public._sl_people(p_co) where id = p_sid) then raise exception 'unknown person'; end if;
  delete from public.link_codes where co = p_co and sid = p_sid; t := lpad(((('x' || encode(gen_random_bytes(6), 'hex'))::bit(48)::bigint) % 100000000)::text, 8, '0');
  insert into public.link_codes values (public._sl_hash('code|' || t), p_co, p_sid, now() + interval '24 hours') on conflict (code_hash) do nothing; return t;
end $$;

-- why someone needs leave, and emergencies, are between that person and Vasanth: the shared studio devices can't read or change them. The same for what customers said (co/gd/feedback)
-- files and story pictures from phones: studio devices may open them like the photos in the chat, and add a new document in the same form, but not change or remove one
drop policy if exists "staff link private" on public.docs; drop policy if exists "staff link add" on public.docs; drop policy if exists "staff link change" on public.docs; drop policy if exists "staff link remove" on public.docs;
create policy "staff link private" on public.docs as restrictive for select to authenticated using (path !~ '^co/((gd|ccf)/(leaveask|sos|clockplace)|gd/feedback|ccf/voice)/' or (select public.pin_who()) ~ '^owner[|]');
create policy "staff link add" on public.docs as restrictive for insert to authenticated with check (path !~ '^co/((gd|ccf)/(leaveask|sos|clockplace|linkfile)|gd/feedback|ccf/voice)/' or (select public.pin_who()) ~ '^owner[|]'
  or (path ~ '^co/(gd|ccf)/linkfile/[A-Za-z0-9~._-]{6,80}$' and left(data->>'data', 37) = 'data:application/octet-stream;base64,' and length(data->>'data') <= 2900000));   -- a document sent from a studio computer; adding only
create policy "staff link change" on public.docs as restrictive for update to authenticated using (path !~ '^co/((gd|ccf)/(leaveask|sos|clockplace|linkfile)|gd/feedback|ccf/voice)/' or (select public.pin_who()) ~ '^owner[|]') with check (path !~ '^co/((gd|ccf)/(leaveask|sos|clockplace|linkfile)|gd/feedback|ccf/voice)/' or (select public.pin_who()) ~ '^owner[|]');
create policy "staff link remove" on public.docs as restrictive for delete to authenticated using (path !~ '^co/((gd|ccf)/(leaveask|sos|clockplace|linkfile)|gd/feedback|ccf/voice)/' or (select public.pin_who()) ~ '^owner[|]');

-- the reading account of Vasanth's assistant (digi_reader, if there is one) reads all records; these private ones stay closed to it too
do $$ begin if exists (select 1 from pg_roles where rolname = 'digi_reader') then
  drop policy if exists "staff link private digi" on public.docs;
  create policy "staff link private digi" on public.docs as restrictive for select to digi_reader using (path !~ '^co/((gd|ccf)/(leaveask|sos|clockplace)|ccf/voice)/'); end if; end $$;

do $$ declare f text; begin   -- only the two doors can be called from outside
  for f in select oid::regprocedure::text from pg_proc where pronamespace = 'public'::regnamespace and proname like '\_sl\_%' loop execute 'revoke all on function ' || f || ' from public, anon, authenticated'; end loop; end $$;
revoke all on function public.staff_link(text, text, jsonb), public.staff_link_code(text, text) from public, anon, authenticated;
grant execute on function public.staff_link(text, text, jsonb) to anon, authenticated;
grant execute on function public.staff_link_code(text, text) to authenticated;
