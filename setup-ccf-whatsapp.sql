-- WhatsApp of Candid Cine Frame (0701 6000 29) inside GLO Books. On the live database since 2 Jan 2027 (his yes by voice, 10:11 PM), both ticks off. Goes with supabase/functions/ccf-whatsapp.
-- Run after setup-pin.sql, setup-office-google.sql (office_who) and setup-staff-alerts.sql. Safe to run twice. Changes no table or function of GLO DIGITAL's WhatsApp or of the planner; it only reads jobs and date requests.
-- Decided by Vasanth, 2 Jan 2027: only he sees and answers these chats, no staff. A new inquiry gets the planner link by itself, once. One reminder after 2 days when they have not started. Everything else waits for him, with an alert.
-- A number that stands on a job is a customer, not an inquiry: no link, it goes straight to him.
-- Both automatic messages are OFF until he ticks them (cw_opts). While off, every message waits for him.
-- Undo: select cron.unschedule('ccf whatsapp reminder'); drop function _cw_ring(text), _cw_who(), _cw_phone(text), _cw_booked(text), _cw_started(text,timestamptz), _cw_due(), _cw_remind(), cw_may(text), cw_list(), cw_get(text,bigint), cw_done(text), cw_opts(jsonb), cw_server(text,jsonb); drop table cw_msg, cw_chat, cw_set;
create table if not exists public.cw_chat (
  phone text primary key check (phone ~ '^[0-9]{6,20}$'), name text not null default '', first_at timestamptz not null default now(), last_in timestamptz, last_at timestamptz not null default now(),
  linked_at timestamptz, reminded_at timestamptz, wait boolean not null default false, rung_at timestamptz);   -- wait = Vasanth still has to answer
create table if not exists public.cw_msg (
  id bigint generated always as identity primary key, wid text unique, phone text not null references public.cw_chat(phone) on delete cascade, out boolean not null default false,
  kind text not null default 'text', body text not null default '', media text, mime text, fname text, path text, auto text check (auto in ('link', 'remind')), status text not null default '', err text, at timestamptz not null default now());
create unique index if not exists cw_msg_auto on public.cw_msg(phone, auto) where auto is not null;   -- the link once, the reminder once, whatever happens
create index if not exists cw_msg_phone on public.cw_msg(phone, id desc);
create table if not exists public.cw_set (id int primary key check (id = 1), auto boolean not null default false, remind boolean not null default false, at timestamptz not null default now());
insert into public.cw_set(id) values (1) on conflict (id) do nothing;
do $$ declare t text; begin foreach t in array array['cw_chat','cw_msg','cw_set'] loop
  execute format('alter table public.%I enable row level security', t);
  execute format('revoke all on public.%I from public, anon, authenticated', t);
end loop; end $$;
insert into storage.buckets(id, name, public) values ('ccf-whatsapp', 'ccf-whatsapp', false) on conflict (id) do nothing;   -- private: only the server function opens it

-- the owner with his PIN typed on this device, nobody else
create or replace function public._cw_who() returns boolean language sql stable security definer set search_path = public as $$ select coalesce((public.office_who()->>'owner')::boolean, false) $$;
-- a number as WhatsApp writes it: 077..., 77..., +94 77... and 0094... are the same person
create or replace function public._cw_phone(p text) returns text language sql immutable set search_path = public as $$
  select case when d ~ '^00' then substr(d, 3) when d ~ '^0[0-9]{9}$' then '94' || substr(d, 2) when d ~ '^7[0-9]{8}$' then '94' || d else d end from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') d) x $$;
create or replace function public._cw_booked(p_phone text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.docs where coll = 'co/ccf/jobs' and coalesce(data->>'status', '') <> 'cancelled' and (public._cw_phone(data->>'phone') = p_phone
    or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(data->'contacts') = 'array' then data->'contacts' else '[]' end) k where public._cw_phone(k->>'phone') = p_phone))) $$;
-- started = they asked for their date on the planner page with the same number
create or replace function public._cw_started(p_phone text, p_since timestamptz) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('day', to_char(r.day, 'YYYY-MM-DD'), 'names', concat_ws(' & ', nullif(r.bride, ''), nullif(r.groom, '')), 'venue', r.venue, 'at', r.created_at)
    from public.ccf_date_requests r where public._cw_phone(r.phone) = p_phone and r.created_at > p_since - interval '1 hour' order by r.created_at desc limit 1 $$;
create or replace function public.cw_may(p_phone text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('open', c.last_in > now() - interval '24 hours') from public.cw_chat c where c.phone = p_phone and public._cw_who() $$;
-- state: wait = answer needed, started = on the planner, done = answered, link = has the link, remind = reminded
create or replace function public.cw_list() returns jsonb language sql stable security definer set search_path = public as $$
  select case when not public._cw_who() then null else jsonb_build_object('auto', (select auto from public.cw_set where id = 1), 'remind', (select remind from public.cw_set where id = 1), 'rows', coalesce((select jsonb_agg(jsonb_build_object(
    'phone', c.phone, 'name', c.name, 'at', c.last_at, 'lastIn', c.last_in, 'booked', public._cw_booked(c.phone), 'start', s.v,
    'text', (select case when m.body <> '' then left(m.body, 80) else m.kind end from public.cw_msg m where m.phone = c.phone order by m.id desc limit 1),
    'state', case when c.wait then 'wait' when s.v is not null then 'started' when exists (select 1 from public.cw_msg m where m.phone = c.phone and m.out and m.auto is null and m.status <> 'failed') then 'done'
      when c.reminded_at is not null then 'remind' when c.linked_at is not null then 'link' else 'done' end) order by c.wait desc, c.last_at desc)
    from (select * from public.cw_chat order by wait desc, last_at desc limit 300) c left join lateral (select public._cw_started(c.phone, c.first_at) v) s on true), '[]')) end $$;
create or replace function public.cw_get(p_phone text, p_before bigint default null) returns jsonb language sql stable security definer set search_path = public as $$
  select case when public.cw_may(p_phone) is null then null else jsonb_build_object('open', public.cw_may(p_phone)->'open', 'rows', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'out', m.out, 'kind', m.kind, 'body', m.body,
    'file', m.path is not null, 'wait', m.media is not null and m.path is null, 'mime', m.mime, 'fname', m.fname, 'auto', m.auto, 'status', m.status, 'err', m.err, 'at', m.at) order by m.id)
    from (select * from public.cw_msg where phone = p_phone and (p_before is null or id < p_before) order by id desc limit 60) m), '[]')) end $$;
-- "No answer needed"
create or replace function public.cw_done(p_phone text) returns boolean language plpgsql security definer set search_path = public as $$
begin if not public._cw_who() then return false; end if; update public.cw_chat set wait = false where phone = p_phone; return found; end $$;
-- the two ticks. null = only read
create or replace function public.cw_opts(p_set jsonb default null) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._cw_who() then return null; end if;
  if p_set is not null then update public.cw_set set auto = coalesce((p_set->>'auto')::boolean, auto), remind = coalesce((p_set->>'remind')::boolean, remind), at = now() where id = 1; end if;
  return (select jsonb_build_object('auto', auto, 'remind', remind) from public.cw_set where id = 1);
end $$;

-- who gets the reminder now: link sent 2 to 5 days ago and not failed, nobody wrote since, not started, no job, by day in Colombo
create or replace function public._cw_due() returns setof text language sql stable security definer set search_path = public as $$
  select c.phone from public.cw_chat c where (select remind from public.cw_set where id = 1) and extract(hour from now() at time zone 'Asia/Colombo') between 9 and 18
    and c.linked_at between now() - interval '5 days' and now() - interval '48 hours' and c.reminded_at is null and not c.wait
    and exists (select 1 from public.cw_msg m where m.phone = c.phone and m.auto = 'link' and m.status <> 'failed')
    and not exists (select 1 from public.cw_msg m where m.phone = c.phone and m.auto is null and m.at > c.linked_at)
    and public._cw_started(c.phone, c.first_at) is null and not public._cw_booked(c.phone) $$;
create or replace function public._cw_remind() returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public._cw_due()) then
    perform net.http_post(url := regexp_replace(url, '[^/]+$', 'ccf-whatsapp'), body := '{"op":"due"}'::jsonb, headers := jsonb_build_object('content-type', 'application/json', 'apikey', apikey), timeout_milliseconds := 20000) from public.link_keys where id = 1;
  end if;
end $$;
do $$ begin if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('ccf whatsapp reminder', '17 * * * *', 'select public._cw_remind()'); end if; end $$;

-- only for the function ccf-whatsapp (service key). Meta may send the same thing again: the same wid is kept once.
create or replace function public.cw_server(p_act text, p_arg jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public as $$
declare n bigint; f text := p_arg->>'phone'; c public.cw_chat; t timestamptz := least(coalesce(to_timestamp((p_arg->>'ts')::bigint), now()), now()); link boolean := false; r jsonb;
begin
  if p_act = 'in' then
    insert into public.cw_chat(phone, name, first_at, last_in, last_at) values (f, left(coalesce(p_arg->>'name', ''), 80), t, t, t)
      on conflict (phone) do update set name = case when excluded.name <> '' then excluded.name else cw_chat.name end;
    select * into c from public.cw_chat where phone = f for update;   -- two messages of one person wait for each other, so the link can't go twice
    insert into public.cw_msg(wid, phone, kind, body, media, mime, fname, at) values (p_arg->>'wid', f, p_arg->>'kind', left(coalesce(p_arg->>'body', ''), 5000), p_arg->>'media', p_arg->>'mime', left(p_arg->>'fname', 200), t)
      on conflict (wid) do nothing returning id into n;
    if n is null then return '{}'; end if;
    link := c.linked_at is null and t > now() - interval '12 hours' and (select auto from public.cw_set where id = 1) and not public._cw_booked(f)
      and not exists (select 1 from public.cw_msg m where m.phone = f and m.id <> n);
    update public.cw_chat set last_in = greatest(last_in, t), last_at = greatest(last_at, t), linked_at = case when link then now() else linked_at end, wait = wait or not link where phone = f;
    if not link then perform public._cw_ring(f); end if;
    return jsonb_build_object('id', n, 'link', link);
  elsif p_act = 'status' then   -- never backwards: "read" can arrive before "delivered"
    update public.cw_msg set status = p_arg->>'status', err = coalesce(p_arg->>'err', err) where wid = p_arg->>'wid' and out
      and coalesce(array_position(array['sent','delivered','read'], p_arg->>'status'), 9) > coalesce(array_position(array['sent','delivered','read'], status), 0) returning phone into f;
    if f is not null and p_arg->>'status' = 'failed' then update public.cw_chat set wait = true where phone = f; perform public._cw_ring(f); end if; return '{"ok":true}';
  elsif p_act = 'new' then   -- written down before it is sent, so nothing leaves without a record
    insert into public.cw_msg(phone, out, body, auto, status) values (f, true, p_arg->>'body', p_arg->>'auto', 'sending') on conflict (phone, auto) where auto is not null do nothing returning id into n;
    if n is not null then update public.cw_chat set last_at = now() where phone = f; end if; return jsonb_build_object('id', n);
  elsif p_act = 'sent' then   -- an answer of Vasanth's clears the chat, an automatic message never does
    update public.cw_msg set wid = p_arg->>'wid', status = 'sent' where id = (p_arg->>'id')::bigint and out returning phone, auto is null into f, link;
    if link then update public.cw_chat set wait = false where phone = f; end if; return '{"ok":true}';
  elsif p_act = 'failed' then   -- an automatic message that did not go is his to answer
    update public.cw_msg set status = 'failed', err = left(p_arg->>'err', 200) where id = (p_arg->>'id')::bigint and out returning phone, auto is not null into f, link;
    if link then update public.cw_chat set wait = true where phone = f; perform public._cw_ring(f); end if; return '{"ok":true}';
  elsif p_act = 'due' then   -- taken once, even when two calls come together
    with q as (update public.cw_chat set reminded_at = now() where phone in (select public._cw_due()) and reminded_at is null returning phone) select coalesce(jsonb_agg(phone), '[]') into r from q; return r;
  elsif p_act = 'need' then
    return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'phone', phone, 'media', media, 'mime', mime)), '[]') from (select * from public.cw_msg where media is not null and path is null
      and at > now() - interval '7 days' and (p_arg->>'id' is null or id = (p_arg->>'id')::bigint) order by id desc limit 5) q);
  elsif p_act = 'file' then update public.cw_msg set path = p_arg->>'path' where id = (p_arg->>'id')::bigint; return '{"ok":true}';
  elsif p_act = 'path' then return (select jsonb_build_object('phone', phone, 'path', path, 'fname', fname) from public.cw_msg where id = (p_arg->>'id')::bigint);
  end if;
  return '{"ok":false}';
end $$;
-- rings Vasanth's phone, at most once in 10 minutes for one couple, without name, number or words. A fault here never stops a message from being saved.
create or replace function public._cw_ring(p_phone text) returns void language plpgsql security definer set search_path = public as $$
begin
  update public.cw_chat set rung_at = now() where phone = p_phone and coalesce(rung_at, '-infinity') < now() - interval '10 minutes'; if not found then return; end if;
  if not exists (select 1 from public.link_push) then return; end if;
  insert into public.link_alert(id, co, k, ch) values (md5('cwa' || p_phone || now()), 'ccf', 'cwa', '') on conflict (id) do nothing; perform public._sl_wake();
exception when others then raise warning 'ccf whatsapp alert: %', sqlerrm;
end $$;
revoke all on function public._cw_who(), public._cw_phone(text), public._cw_booked(text), public._cw_started(text, timestamptz), public._cw_due(), public._cw_remind(), public._cw_ring(text), public.cw_server(text, jsonb),
  public.cw_may(text), public.cw_list(), public.cw_get(text, bigint), public.cw_done(text), public.cw_opts(jsonb) from public, anon, authenticated;
grant execute on function public.cw_may(text), public.cw_list(), public.cw_get(text, bigint), public.cw_done(text), public.cw_opts(jsonb) to authenticated;
grant execute on function public.cw_server(text, jsonb) to service_role;
