-- WhatsApp of GLO DIGITAL inside GLO Books. On the live database since 26 Dec 2026. Goes with supabase/functions/whatsapp.
-- Run after setup-pin.sql and setup-office-google.sql (office_who). Safe to run twice.
-- Who sees what: the owner everything, and the members of GLO staff the owner has ticked (wa_set.team, wa_team); other GLO staff only the customers the owner gave to them; Candid Cine Frame nobody.
-- A customer who wrote to another phone: wa_start opens a chat with their own number and takes the forwarded photos along. Until they answer, Meta allows only a ready message.
-- No browser reads or writes the tables: reading goes through wa_list and wa_get, writing only through the server function.
-- Bills: every member of GLO staff who has typed a PIN may send the bill of an order (wa_bill), once the owner has ticked it in Settings (settings.waBill); before that only the owner, to try it.
-- Online store: once the owner has ticked it (settings.waStore), a new OG- order and an OG- order that becomes ready are put in wa_due by a trigger and the function is woken (pg_net).
--   Whatever goes wrong there can never stop the order from being saved. The bank account for customers stands in wa_set: only the owner with a PIN reads or changes it.
-- Undo: drop trigger "whatsapp store" on docs; drop function _wa_store(), wa_bank(jsonb), wa_bill(text), wa_list(), wa_get(text,bigint), wa_give(text,text), wa_team(jsonb), wa_start(text,text,bigint[]), wa_may(text), wa_server(text,jsonb), _wa_who(); drop table wa_msg, wa_chat, wa_due, wa_set;
create table if not exists public.wa_chat (
  phone text primary key check (phone ~ '^[0-9]{6,20}$'), name text not null default '', sid text,   -- sid = who answers; null = only the owner
  last_in timestamptz, last_at timestamptz not null default now(), read_id bigint not null default 0);
create table if not exists public.wa_msg (
  id bigint generated always as identity primary key, wid text unique, phone text not null references public.wa_chat(phone) on delete cascade,
  out boolean not null default false, kind text not null default 'text', body text not null default '',
  media text, mime text, fname text, path text, sid text, status text not null default '', err text, at timestamptz not null default now());
alter table public.wa_msg add column if not exists ref text;   -- what a message belongs to, e.g. bill:<order id>; only one at a time, so a bill can't go out twice
create unique index if not exists wa_msg_ref on public.wa_msg(ref);
create index if not exists wa_msg_phone on public.wa_msg(phone, id desc);
create index if not exists wa_msg_media on public.wa_msg(id) where media is not null and path is null;
create table if not exists public.wa_due (ref text primary key, oid text not null, kind text not null, at timestamptz not null default now(), sent timestamptz);
create table if not exists public.wa_set (id int primary key check (id = 1), bank jsonb not null default '{}', by text, at timestamptz not null default now());
alter table public.wa_set add column if not exists team jsonb not null default '[]';   -- the staff who see all customers
alter table public.wa_chat add column if not exists started timestamptz;   -- opened by us with wa_start, so it is in the list before the customer has written
do $$ declare t text; begin foreach t in array array['wa_chat','wa_msg','wa_due','wa_set'] loop
  execute format('alter table public.%I enable row level security', t);
  execute format('revoke all on public.%I from public, anon, authenticated', t);
end loop; end $$;
insert into storage.buckets(id, name, public) values ('whatsapp', 'whatsapp', false) on conflict (id) do nothing;   -- private: no policy, so only the server function opens it

create or replace function public._wa_who() returns jsonb language sql stable security definer set search_path = public as $$
  select w || jsonb_build_object('all', (w->>'owner')::boolean or coalesce((select team ? (w->>'sid') from public.wa_set where id = 1), false)) from (select public.office_who() w) x where w->>'co' = 'gd' $$;
create or replace function public.wa_may(p_phone text) returns jsonb language sql stable security definer set search_path = public as $$
  select w || jsonb_build_object('open', c.last_in > now() - interval '24 hours') from public._wa_who() w join public.wa_chat c on c.phone = p_phone
  where (w->>'all')::boolean or c.sid = w->>'sid' $$;
-- also customers who have only got a bill (owner, 28 Dec 2026), but not where every message failed, e.g. a number without WhatsApp
create or replace function public.wa_list() returns jsonb language sql stable security definer set search_path = public as $$
  select case when w is null then null else jsonb_build_object('owner', (w->>'owner')::boolean, 'all', (w->>'all')::boolean, 'rows', coalesce((select jsonb_agg(jsonb_build_object(
    'phone', c.phone, 'name', c.name, 'sid', c.sid, 'at', c.last_at, 'lastIn', c.last_in,
    'text', (select case when m.body <> '' then left(m.body, 80) else m.kind end from public.wa_msg m where m.phone = c.phone order by m.id desc limit 1),
    'unread', (select count(*) from public.wa_msg m where m.phone = c.phone and m.id > c.read_id and (not m.out or m.status = 'failed' and m.ref like 'store:%'))) order by c.last_at desc)
    from (select * from public.wa_chat where (last_in is not null or started is not null or exists (select 1 from public.wa_msg f where f.phone = wa_chat.phone and (f.status <> 'failed' or f.ref like 'store:%')))
      and ((w->>'all')::boolean or sid = w->>'sid') order by last_at desc limit 300) c), '[]')) end from (select public._wa_who() w) x $$;
-- may this person send the bill of an order, and how far is it
create or replace function public.wa_bill(p_order text) returns jsonb language sql stable security definer set search_path = public as $$
  select w || jsonb_build_object('on', coalesce((select data->'waBill' = 'true'::jsonb from public.docs where path = 'co/gd/cfg/settings'), false))
    || coalesce((select jsonb_build_object('status', m.status, 'err', m.err, 'at', m.at) from public.wa_msg m where m.ref = 'bill:' || p_order), '{}')
    || jsonb_build_object('store', (select jsonb_object_agg(split_part(m.ref, ':', 2), m.status) from public.wa_msg m where m.ref in ('store:order:' || p_order, 'store:ready:' || p_order))) from public._wa_who() w $$;
-- the bank account that online customers get: the owner only. null = only read
create or replace function public.wa_bank(p_bank jsonb default null) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not coalesce((public._wa_who()->>'owner')::boolean, false) then return null; end if;
  if p_bank is not null then
    insert into public.wa_set(id, bank, by) values (1, jsonb_build_object('bank', left(trim(p_bank->>'bank'), 90), 'name', left(trim(p_bank->>'name'), 90), 'no', left(trim(p_bank->>'no'), 40)), public._wa_who()->>'sid')
      on conflict (id) do update set bank = excluded.bank, by = excluded.by, at = now(); end if;
  return coalesce((select bank from public.wa_set where id = 1), '{}');
end $$;
create or replace function public._wa_store() returns trigger language plpgsql security definer set search_path = public as $$
declare k text := case when tg_op = 'INSERT' then 'order' else 'ready' end; o text := regexp_replace(new.path, '^.*/', '');
begin
  if new.data->'web' is null or not coalesce((select data->'waStore' = 'true'::jsonb from public.docs where path = 'co/gd/cfg/settings'), false) then return null; end if;
  if k = 'order' and (new.data->>'by' is distinct from 'web' or coalesce(new.data->>'ts', '') < to_char(now() at time zone 'utc' - interval '2 hours', 'YYYY-MM-DD"T"HH24:MI:SS')) then return null; end if;   -- old records, for example a backup that is put back
  if k = 'ready' and (new.data->>'status' is distinct from 'ready' or old.data->>'status' is not distinct from 'ready') then return null; end if;
  insert into public.wa_due(ref, oid, kind) values (k || ':' || o, o, k) on conflict (ref) do nothing;
  if found then perform net.http_post(url := regexp_replace(url, '[^/]+$', 'whatsapp'), body := '{"op":"store"}'::jsonb, headers := jsonb_build_object('content-type', 'application/json', 'apikey', apikey), timeout_milliseconds := 20000) from public.link_keys where id = 1; end if;
  return null;
exception when others then raise warning 'whatsapp store: %', sqlerrm; return null;
end $$;
drop trigger if exists "whatsapp store" on public.docs;
create trigger "whatsapp store" after insert or update on public.docs for each row when (new.coll = 'co/gd/orders' and new.data->>'series' = 'OG-') execute function public._wa_store();
revoke all on function public._wa_store(), public.wa_bank(jsonb) from public, anon, authenticated;
grant execute on function public.wa_bank(jsonb) to authenticated;
-- the newest 60, or 60 older ones before p_before; opening a chat marks it read
create or replace function public.wa_get(p_phone text, p_before bigint default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb; begin
  if public.wa_may(p_phone) is null then return null; end if;
  if p_before is null then update public.wa_chat set read_id = coalesce((select max(id) from public.wa_msg where phone = p_phone), 0) where phone = p_phone; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'out', m.out, 'kind', m.kind, 'body', m.body, 'file', m.path is not null, 'wait', m.media is not null and m.path is null,
    'mime', m.mime, 'fname', m.fname, 'sid', m.sid, 'status', m.status, 'err', m.err, 'at', m.at) order by m.id), '[]') into r
    from (select * from public.wa_msg where phone = p_phone and (p_before is null or id < p_before) order by id desc limit 60) m;
  return jsonb_build_object('rows', r, 'open', public.wa_may(p_phone)->'open');
end $$;
-- the owner gives a customer to a member of GLO staff, or takes it back (null)
create or replace function public.wa_give(p_phone text, p_sid text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce((public._wa_who()->>'owner')::boolean, false) then return false; end if;
  if p_sid is not null and public._pin_person('gd', p_sid) is null then return false; end if;
  update public.wa_chat set sid = p_sid where phone = p_phone; return found;
end $$;
-- who sees all customers: only the owner reads or changes it. null = only read
create or replace function public.wa_team(p_team jsonb default null) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not coalesce((public._wa_who()->>'owner')::boolean, false) then return null; end if;
  if p_team is not null then
    insert into public.wa_set(id, team) values (1, (select coalesce(jsonb_agg(distinct x), '[]') from jsonb_array_elements_text(p_team) x where public._pin_person('gd', x) is not null))
      on conflict (id) do update set team = excluded.team; end if;
  return coalesce((select team from public.wa_set where id = 1), '[]');
end $$;
-- a chat with the number of a customer who wrote somewhere else; p_ids = messages (photos) of a chat this person sees, copied as a note for staff, not sent to anybody
create or replace function public.wa_start(p_phone text, p_name text, p_ids bigint[] default '{}') returns boolean language plpgsql security definer set search_path = public as $$
declare w jsonb := public._wa_who(); had boolean; begin
  if w is null or p_phone !~ '^[1-9][0-9]{8,14}$' or coalesce(array_length(p_ids, 1), 0) > 10 then return false; end if;
  if exists(select 1 from unnest(p_ids) i left join public.wa_msg m on m.id = i where m.id is null or public.wa_may(m.phone) is null) then return false; end if;
  select true into had from public.wa_chat where phone = p_phone;
  if had and public.wa_may(p_phone) is null and exists(select 1 from public.wa_chat where phone = p_phone and (last_in is not null or started is not null)) then return false; end if;   -- somebody else's customer
  insert into public.wa_chat(phone, name, sid, started) values (p_phone, left(trim(coalesce(p_name, '')), 80), case when (w->>'all')::boolean then null else w->>'sid' end, now())
    on conflict (phone) do update set started = now(), last_at = now(), name = case when wa_chat.name = '' then excluded.name else wa_chat.name end, sid = coalesce(wa_chat.sid, excluded.sid);
  insert into public.wa_msg(phone, out, kind, body, media, mime, fname, path, sid, status)
    select p_phone, true, m.kind, m.body, case when m.path is null then m.media end, m.mime, m.fname, m.path, w->>'sid', 'note' from public.wa_msg m where m.id = any(p_ids) and m.phone <> p_phone
      and not exists(select 1 from public.wa_msg o where o.phone = p_phone and o.status = 'note' and o.path = m.path) order by m.id;
  return true;
end $$;
revoke all on function public.wa_team(jsonb), public.wa_start(text,text,bigint[]) from public, anon;
grant execute on function public.wa_team(jsonb), public.wa_start(text,text,bigint[]) to authenticated;
revoke all on function public._wa_who(), public.wa_may(text), public.wa_bill(text), public.wa_list(), public.wa_get(text,bigint), public.wa_give(text,text) from public, anon;
revoke all on function public._wa_who() from authenticated;
grant execute on function public.wa_may(text), public.wa_bill(text), public.wa_list(), public.wa_get(text,bigint), public.wa_give(text,text) to authenticated;

-- only for the function whatsapp (service key). Meta may send the same thing again: the same wid is kept once.
create or replace function public.wa_server(p_act text, p_arg jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public as $$
declare n bigint; r jsonb; t timestamptz := least(coalesce(to_timestamp((p_arg->>'ts')::bigint), now()), now());
begin
  if p_act = 'in' then
    insert into public.wa_chat(phone, name, last_in, last_at) values (p_arg->>'phone', left(coalesce(p_arg->>'name', ''), 80), t, t)
      on conflict (phone) do update set name = case when excluded.name <> '' then excluded.name else wa_chat.name end;
    insert into public.wa_msg(wid, phone, kind, body, media, mime, fname, at) values (p_arg->>'wid', p_arg->>'phone', p_arg->>'kind', left(coalesce(p_arg->>'body', ''), 5000), p_arg->>'media', p_arg->>'mime', left(p_arg->>'fname', 200), t)
      on conflict (wid) do nothing returning id into n;
    if n is not null then update public.wa_chat set last_in = greatest(last_in, t), last_at = greatest(last_at, t) where phone = p_arg->>'phone'; end if;
    return jsonb_build_object('id', n);
  elsif p_act = 'status' then   -- never backwards: "read" can arrive before "delivered"
    update public.wa_msg set status = p_arg->>'status', err = coalesce(p_arg->>'err', err) where wid = p_arg->>'wid' and out
      and coalesce(array_position(array['sent','delivered','read'], p_arg->>'status'), 9) > coalesce(array_position(array['sent','delivered','read'], status), 0); return '{"ok":true}';
  elsif p_act = 'new' then   -- written down before it is sent, so nothing leaves without a record
    if p_arg->>'ref' is not null then   -- a bill: the customer may be new, and the owner's list is not pushed about
      insert into public.wa_chat(phone, name) values (p_arg->>'phone', left(coalesce(p_arg->>'name', ''), 80)) on conflict (phone) do nothing;
      -- again: a bill that failed, or the same one once more on purpose, but never within a minute of the last
      if (p_arg->>'again')::boolean then update public.wa_msg set ref = null where ref = p_arg->>'ref' and (status = 'failed' or at < now() - interval '1 minute'); end if;
    end if;
    insert into public.wa_msg(phone, out, kind, body, fname, sid, status, ref) values (p_arg->>'phone', true, coalesce(p_arg->>'kind', 'text'), p_arg->>'body', p_arg->>'fname', p_arg->>'sid', 'sending', p_arg->>'ref') on conflict (ref) do nothing returning id into n;
    if p_arg->>'ref' is null then update public.wa_chat set last_at = now() where phone = p_arg->>'phone'; end if; return jsonb_build_object('id', n);
  elsif p_act = 'due' then   -- taken once, even when two calls come together; what a lost call left behind goes with the next
    with q as (update public.wa_due set sent = now() where sent is null and at > now() - interval '6 hours' returning oid, kind)
      select coalesce(jsonb_agg(jsonb_build_object('id', q.oid, 'kind', q.kind, 'order', o.data, 'bank', (select bank from public.wa_set where id = 1),
        'settings', (select jsonb_build_object('address', data->'address') from public.docs where path = 'co/gd/cfg/settings'))), '[]') into r from q join public.docs o on o.path = 'co/gd/orders/' || q.oid; return r;
  elsif p_act = 'order' then
    return (select jsonb_build_object('order', o.data, 'settings', (select jsonb_build_object('policies', data->'policies', 'policiesTa', data->'policiesTa', 'whatsapp', data->'whatsapp', 'phones', data->'phones') from public.docs where path = 'co/gd/cfg/settings'))
      from public.docs o where o.path = 'co/gd/orders/' || (p_arg->>'id'));
  elsif p_act = 'sent' then
    update public.wa_msg set wid = p_arg->>'wid', status = 'sent' where id = (p_arg->>'id')::bigint and out; return '{"ok":true}';
  elsif p_act = 'failed' then
    update public.wa_msg set status = 'failed', err = left(p_arg->>'err', 200) where id = (p_arg->>'id')::bigint and out; return '{"ok":true}';
  elsif p_act = 'need' then   -- files still at Meta (kept there 7 days): the one asked for, or the newest few
    return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'phone', phone, 'media', media, 'mime', mime)), '[]') from (select * from public.wa_msg where media is not null and path is null
      and at > now() - interval '7 days' and (p_arg->>'id' is null or id = (p_arg->>'id')::bigint) order by id desc limit 5) q);
  elsif p_act = 'file' then update public.wa_msg set path = p_arg->>'path' where id = (p_arg->>'id')::bigint; return '{"ok":true}';
  elsif p_act = 'path' then return (select jsonb_build_object('phone', phone, 'path', path, 'fname', fname) from public.wa_msg where id = (p_arg->>'id')::bigint);
  end if;
  return '{"ok":false}';
end $$;
revoke all on function public.wa_server(text, jsonb) from public, anon, authenticated;
grant execute on function public.wa_server(text, jsonb) to service_role;
