-- Staff link: the server half of staff/ (staff's own phones). NOT on the live database until Vasanth runs it.
-- Needs setup-pin.sql, setup-read-limits.sql and setup-roster.sql. Adds three small tables and functions, and one extra rule on docs
-- (reasons for leave and emergencies can be read only by the owner). Changes no existing table, function or rule.
-- Why like this: every studio device shares one sign-in that can read almost everything, so it must never be on a personal phone. A staff phone has no
-- sign-in at all. It holds a long secret of its own (only its hash is kept here) and can call ONE function, staff_link(), which gives that one person
-- their own roster, work, leave, emergencies and chats of their own company, and nothing else (no prices, no customer phone numbers).
-- Safe to run twice. Undo: drop policy "staff link private" on public.docs; drop function public.staff_link(text, text, jsonb); drop table public.link_phones, public.link_codes, public.link_tries; (and the _sl_ functions)
create table if not exists public.link_phones (
  id text primary key default encode(extensions.gen_random_bytes(8), 'hex'), token_hash text not null unique, co text not null, sid text not null,
  lang text not null default 'en', made_at timestamptz not null default now(), seen_at timestamptz, pin_at timestamptz, off boolean not null default false);
create table if not exists public.link_codes (code_hash text primary key, co text not null, sid text not null, until timestamptz not null);
create table if not exists public.link_tries (at timestamptz not null default now());
alter table public.link_phones enable row level security; alter table public.link_codes enable row level security; alter table public.link_tries enable row level security;
revoke all on public.link_phones, public.link_codes, public.link_tries from public, anon, authenticated;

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

create or replace function public._sl_view(p_co text, p_sid text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me record; own boolean; cid text; today text := public._sl_day(now()); r jsonb;
begin
  select * into me from public._sl_people(p_co) where id = p_sid; own := me.role = 'owner'; cid := public._sl_cid(p_co, p_sid);
  with w as (select * from public._sl_jobs(p_co)), sh as (select * from public._sl_shoots(p_co)),
  g as (select * from public._sl_list('co/gd/handover') where p_co = 'gd' and (data->>'st' = 'asked' or data->>'ts' > public._sl_iso(now() - interval '2 days'))),
  ch as (select id, data from public._sl_list('co/ccf/chat') where data->>'ch' = 'all~' || p_co or (data->>'ch' like 'dm~%' and cid = any(string_to_array(data->>'ch', '~'))
     and exists (select 1 from public._sl_people(p_co) p where p.id <> p_sid and public._sl_cid(p_co, p.id) = any(string_to_array(data->>'ch', '~'))))),
  rq as (select * from public._sl_list('co/' || p_co || '/leaveask') where case when own then data->>'st' = 'wait' else data->>'sid' = p_sid and (data->>'st' = 'wait' or (data->>'st' in ('yes', 'no') and data->'days'->>-1 >= today)) end),
  so as (select * from public._sl_list('co/' || p_co || '/sos') where data->>'st' = 'on' and case when own then data->>'seen' = '' else data->>'sid' = p_sid and data->>'ts' > public._sl_iso(now() - interval '12 hours') end)
  select jsonb_build_object('ok', true, 'now', public._sl_iso(now()), 'co', p_co, 'me', jsonb_build_object('id', p_sid, 'cid', cid, 'name', me.name, 'role', me.role, 'owner', own), 'boss', 'vasanth',
   'people', (select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'role', role) order by n) from public._sl_people(p_co)),
   'bossPhone', coalesce((select data->>'bossPhone' from public.docs where path = 'co/' || p_co || '/cfg/stafflink'), ''),
   'off', public._sl_off(p_co),
   'hol', coalesce((select jsonb_object_agg(e.key, e.value) from public._sl_list('co/gd/holidays') h, jsonb_each(case when jsonb_typeof(h.data->'days') = 'object' then h.data->'days' else '{}' end) e where h.id >= left(today, 7)), '{}'),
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
   'chat', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'ch', data->>'ch', 'from', data->>'from', 'text', coalesce(data->>'text', ''), 'ts', data->>'ts') order by data->>'ts') from (select * from ch order by data->>'ts' desc limit 300) c), '[]'),
   'reads', coalesce((select data->'ch' from public.docs where path = 'co/ccf/reads/' || cid), '{}'),
   'seen', coalesce((select jsonb_object_agg(k, v) from (select e.key k, max(e.value #>> '{}') v from public._sl_people(p_co) p join public.docs d on d.path = 'co/ccf/reads/' || public._sl_cid(p_co, p.id), jsonb_each(case when jsonb_typeof(d.data->'ch') = 'object' then d.data->'ch' else '{}' end) e
      where p.id <> p_sid and e.key like 'dm~%' and cid = any(string_to_array(e.key, '~')) group by 1) s), '{}'),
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
  if p_act = 'load' then return public._sl_view(co, me.id); end if;
  if p_act in ('leave', 'unleave', 'give', 'ungive', 'answer', 'sos', 'soslate', 'sosoff', 'say', 'decide', 'seen', 'phoneoff') and aid !~ '^[A-Za-z0-9_-]{6,60}$' then return '{"ok":false,"error":"id"}'; end if;
  perform pg_advisory_xact_lock(hashtextextended('staff_link|' || co, 0));                                 -- two people at the same moment

  if p_act = 'say' then
    t := a->>'ch';
    if coalesce(trim(a->>'text'), '') = '' or not (t = 'all~' || co or exists (select 1 from public._sl_people(co) p where p.id <> me.id and public._sl_dm(cid, public._sl_cid(co, p.id)) = t)) then return '{"ok":false,"error":"ch"}'; end if;
    perform public._sl_say(t || '~' || aid, t, cid, a->>'text'); return ok;
  elsif p_act = 'read' then
    t := a->>'ch'; if t is null or not (t = 'all~' || co or (t like 'dm~%' and cid = any(string_to_array(t, '~')))) then return '{"ok":false,"error":"ch"}'; end if;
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
  elsif p_act = 'phoneoff' then update public.link_phones p set off = true where p.id = aid and p.co = here.co; return ok; end if;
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

-- why someone needs leave, and emergencies, are between that person and Vasanth: the shared studio devices can't read or change them
drop policy if exists "staff link private" on public.docs;
create policy "staff link private" on public.docs as restrictive for all to authenticated
  using (path !~ '^co/(gd|ccf)/(leaveask|sos)/' or (select public.pin_who()) ~ '^owner[|]')
  with check (path !~ '^co/(gd|ccf)/(leaveask|sos)/' or (select public.pin_who()) ~ '^owner[|]');

do $$ declare f text; begin   -- only the two doors can be called from outside
  for f in select oid::regprocedure::text from pg_proc where pronamespace = 'public'::regnamespace and proname like '\_sl\_%' loop execute 'revoke all on function ' || f || ' from public, anon, authenticated'; end loop; end $$;
revoke all on function public.staff_link(text, text, jsonb), public.staff_link_code(text, text) from public, anon, authenticated;
grant execute on function public.staff_link(text, text, jsonb) to anon, authenticated;
grant execute on function public.staff_link_code(text, text) to authenticated;
