-- Staff link: voice calls in the chat. The first version is live since 26 Dec 2026; this one adds a second call (hold, call waiting, joining) and is NOT live until Vasanth runs it.
-- First: setup-staff-link.sql (live), the new setup-staff-alerts.sql (it knows the ring of a call), and staff-alert deployed again. Then this script.
-- What it does: two phones that want to talk have to swap one small "how to reach me" text each. This table holds that for the moment of the call.
-- The voice itself goes straight from phone to phone (or through a relay, see supabase/functions/staff-ice), locked on the way. It never comes here and is never recorded.
-- Kept: who called whom and when, for one day, and one line in their own chat ("Voice call, 2:10" or "Missed call").
-- Companies apart: the same rule as the chat (_sl_mine). Changes no existing table or rule. Safe to run twice.
-- Switched off at first: the owner switches calls on for each company in the app (own name, Calls). Off: no call button for the staff, and a call is refused here.
-- More people in one call: every call stays one line between two phones. The phone that joins them mixes the voices itself; the server knows nothing of it.
-- Undo: drop function public.staff_call(text, text, jsonb), public._sl_calldone(text, text); drop table public.link_call, public.link_call_on;
create table if not exists public.link_call (
  id text primary key, co text not null, a text not null, b text not null, ch text not null, st text not null default 'ring',   -- ring, on, then one of: miss (nobody answered), no (declined), end
  at timestamptz not null default now(), on_at timestamptz, end_at timestamptz, a_phone text not null, b_phone text, a_seen timestamptz not null default now(), b_seen timestamptz,
  rings int not null default 1, rung timestamptz not null default now(), offer text, answer text, n int not null default 1, an int not null default 0);
create index if not exists link_call_open on public.link_call(st) where st in ('ring', 'on');
alter table public.link_call enable row level security; revoke all on public.link_call from public, anon, authenticated;
create table if not exists public.link_call_on (co text primary key check (co in ('gd', 'ccf')), at timestamptz not null default now());   -- a line here = calls are on for that company
alter table public.link_call_on enable row level security; revoke all on public.link_call_on from public, anon, authenticated;

-- a call is over: forget how the phones were reached, and write one line into their chat
create or replace function public._sl_calldone(p_id text, p_st text) returns void language plpgsql security definer set search_path = public as $$
declare c public.link_call; s int; m text; pth text;
begin
  update public.link_call set st = p_st, end_at = now(), offer = null, answer = null where id = p_id and st in ('ring', 'on') returning * into c;
  if c.id is null then return; end if;
  s := case when c.on_at is null then 0 else greatest(1, extract(epoch from now() - c.on_at)::int) end;
  m := case when p_st = 'end' then '📞 Voice call, ' || (s / 60) || ':' || lpad((s % 60)::text, 2, '0') else '📞 Missed call' end;
  pth := c.ch || '~call' || c.id;
  -- the line itself must not ring as a new message: a missed call says so, a finished one is silent
  insert into public.link_alert(id, co, k, who, ch, sent) values (md5('co/ccf/chat/' || pth), c.co, 'missed', c.a, c.ch, case when p_st <> 'miss' then now() end) on conflict (id) do nothing;
  perform public._sl_say(pth, c.ch, c.a, m);
end $$;

-- The door for calls. Same phone secret and same PIN rule as staff_link().
create or replace function public.staff_call(p_token text, p_act text, p_arg jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public as $$
<<here>>
declare arg jsonb := coalesce(p_arg, '{}'); ph public.link_phones; me record; own boolean; cid text; co text; c public.link_call; ch text; sdp text := arg->>'sdp'; cidto text; old text; mine boolean;
  ok constant jsonb := '{"ok":true}'; gone constant jsonb := '{"ok":false,"error":"gone"}';
begin
  if length(arg::text) > 60000 then return '{"ok":false,"error":"big"}'; end if;
  select * into ph from public.link_phones where token_hash = public._sl_hash(coalesce(p_token, '')) and not off;
  if ph.id is null then return '{"ok":false,"error":"phone"}'; end if;
  select * into me from public._sl_people(ph.co) where id = ph.sid; if me.id is null then return '{"ok":false,"error":"phone"}'; end if;
  if ph.pin_at is null or ph.pin_at < now() - interval '18 hours' or exists (select 1 from public.staff_pins s where s.co = ph.co and s.sid = ph.sid and s.must_change) then return '{"ok":false,"error":"pin"}'; end if;
  own := me.role = 'owner'; cid := public._sl_cid(ph.co, ph.sid); co := ph.co;
  if p_act = 'may' then return ok; end if;                                                                  -- staff-ice asks this before it gives out a relay

  -- calls nobody ended: rang too long, or both phones went away
  for old in select id from public.link_call where st = 'ring' and (at < now() - interval '45 seconds' or a_seen < now() - interval '15 seconds') loop perform public._sl_calldone(old, 'miss'); end loop;
  for old in select id from public.link_call where st = 'on' and greatest(a_seen, b_seen) < now() - interval '2 minutes' loop perform public._sl_calldone(old, 'end'); end loop;

  if p_act = 'ring' then                                                                                    -- is somebody calling me?
    select * into c from public.link_call l where l.st = 'ring' and l.b = cid and (own or l.co = here.co) order by l.at desc limit 1;
    return ok || case when own then jsonb_build_object('sw', (select jsonb_object_agg(x, exists (select 1 from public.link_call_on o where o.co = x)) from unnest(array['gd', 'ccf']) x))   -- the owner's phone shows both companies
      else jsonb_build_object('on', exists (select 1 from public.link_call_on o where o.co = here.co)) end || '{"more":true}' || case when c.id is null then '{}' else jsonb_build_object('call', jsonb_build_object('id', c.id, 'co', c.co, 'from', c.a, 'ch', c.ch)) end;
  elsif p_act = 'switch' then
    if not own or coalesce(arg->>'co', '') not in ('gd', 'ccf') then return '{"ok":false,"error":"who"}'; end if;
    if arg->'on' = 'true' then insert into public.link_call_on(co) values (arg->>'co') on conflict do nothing; else delete from public.link_call_on o where o.co = arg->>'co'; end if; return ok;
  elsif p_act = 'start' then
    if own and arg->>'co' in ('gd', 'ccf') then co := arg->>'co'; end if;
    if not exists (select 1 from public.link_call_on o where o.co = here.co) then return '{"ok":false,"error":"shut"}'; end if;
    select * into me from public._sl_people(co) p where case when own then p.role = 'owner' else p.id = ph.sid end limit 1; if me.id is null then return '{"ok":false,"error":"who"}'; end if;
    ch := arg->>'ch'; if ch not like 'dm~%' or not public._sl_mine(ch, co, me.id) then return '{"ok":false,"error":"ch"}'; end if;
    if coalesce(arg->>'id', '') !~ '^[A-Za-z0-9]{10,40}$' or coalesce(sdp, '') !~ '^v=0' then return '{"ok":false,"error":"id"}'; end if;
    perform pg_advisory_xact_lock(hashtextextended('staff_call', 0));
    if exists (select 1 from public.link_call where id = arg->>'id') then return ok; end if;
    delete from public.link_call where at < now() - interval '1 day' and st not in ('ring', 'on');
    if (select count(*) from public.link_call l where l.a = cid and l.at > now() - interval '1 hour') >= 40 then return '{"ok":false,"error":"many"}'; end if;
    cidto := (select x from unnest(string_to_array(substr(ch, 4), '~')) x where x <> cid limit 1);
    if not exists (select 1 from public.link_phones p join public._sl_people(p.co) q on q.id = p.sid where not p.off and (p.co = here.co or cidto = 'vasanth') and public._sl_cid(p.co, p.sid) = cidto) then return '{"ok":false,"error":"nophone"}'; end if;
    if exists (select 1 from public.link_call l where l.st in ('ring', 'on') and ((l.a = cid and l.a_phone <> ph.id) or (l.b = cid and l.st = 'on' and l.b_phone <> ph.id))) then return '{"ok":false,"error":"self"}'; end if;   -- already talking on another phone of mine
    for old in select id from public.link_call l where l.st in ('ring', 'on') and ph.id in (l.a_phone, coalesce(l.b_phone, '')) and not coalesce(arg->'keep', '[]') ? l.id loop perform public._sl_calldone(old, (select case when on_at is null then 'miss' else 'end' end from public.link_call where id = old)); end loop;   -- left over from a page that was closed; "keep" = the calls this phone has on hold
    if (select count(*) from public.link_call l where l.st in ('ring', 'on') and ph.id in (l.a_phone, coalesce(l.b_phone, ''))) >= 4 then return '{"ok":false,"error":"full"}'; end if;
    -- already talking: it rings there as a second call. Busy only while their phone rings or is calling somebody, or has four calls
    if exists (select 1 from public.link_call l where l.st = 'ring' and (l.co = here.co or cidto = 'vasanth') and cidto in (l.a, l.b)) or (select count(*) from public.link_call l where l.st = 'on' and (l.co = here.co or cidto = 'vasanth') and cidto in (l.a, l.b)) >= 4 then return '{"ok":false,"error":"busy"}'; end if;
    old := (select l.id from public.link_call l where l.st = 'on' and (l.co = here.co or cidto = 'vasanth') and cidto in (l.a, l.b) limit 1);
    insert into public.link_call(id, co, a, b, ch, a_phone, offer) values (arg->>'id', co, cid, cidto, ch, ph.id, sdp);
    insert into public.link_alert(id, co, k, who, ch) values ('call~' || (arg->>'id') || '~1', co, 'call', cid, ch) on conflict (id) do nothing; perform public._sl_wake();
    return ok || jsonb_build_object('talking', old is not null, 'alerts', exists (select 1 from public.link_push u join public.link_phones p on p.id = u.phone where not p.off and (p.co = here.co or cidto = 'vasanth') and public._sl_cid(p.co, p.sid) = cidto));
  end if;

  select * into c from public.link_call where id = coalesce(arg->>'id', '') for update;
  if c.id is null or cid not in (c.a, c.b) or not (own or c.co = ph.co) then return gone; end if;
  mine := c.a = cid;                                                                                        -- I am the one who called
  if p_act = 'take' then return case when mine or c.st <> 'ring' then gone else ok || jsonb_build_object('sdp', c.offer) end;
  elsif p_act = 'answer' then
    if mine or c.st <> 'ring' or coalesce(sdp, '') !~ '^v=0' then return gone; end if;                       -- another phone of mine was faster, or they gave up
    update public.link_call set st = 'on', on_at = now(), b_phone = ph.id, b_seen = now(), answer = sdp, an = 1 where id = c.id; return ok;
  elsif p_act = 'no' then if not mine and c.st = 'ring' then perform public._sl_calldone(c.id, 'no'); end if; return ok;
  end if;
  if c.st = 'on' and ph.id not in (c.a_phone, coalesce(c.b_phone, '')) then return gone; end if;             -- the call is on another phone of this person
  if p_act = 'end' then perform public._sl_calldone(c.id, case when c.st = 'ring' then 'miss' else 'end' end); return ok;
  elsif p_act = 'poll' then
    if mine then update public.link_call set a_seen = now() where id = c.id; else update public.link_call set b_seen = now() where id = c.id and st = 'on'; end if;
    if mine and c.st = 'ring' and c.rings < 5 and c.rung < now() - interval '7 seconds' then                -- a web app cannot keep ringing while it is closed, so the alert comes again
      update public.link_call set rings = rings + 1, rung = now() where id = c.id;
      insert into public.link_alert(id, co, k, who, ch) values ('call~' || c.id || '~' || (c.rings + 1), c.co, 'call', c.a, c.ch) on conflict (id) do nothing; perform public._sl_wake(); end if;
    return ok || jsonb_build_object('st', c.st, 'n', c.n, 'an', c.an) || case when mine and c.an > coalesce((arg->>'an')::int, 0) then jsonb_build_object('sdp', c.answer) when not mine and c.st = 'on' and c.n > coalesce((arg->>'n')::int, 0) then jsonb_build_object('sdp', c.offer) else '{}' end;
  elsif p_act = 'again' and c.st = 'on' and coalesce(sdp, '') ~ '^v=0' then                                 -- from Wi-Fi to mobile data in the middle of a call: the phones swap their texts once more
    if mine then update public.link_call set offer = sdp, n = n + 1 where id = c.id; return ok || jsonb_build_object('n', c.n + 1);
    else update public.link_call set answer = sdp, an = (arg->>'n')::int where id = c.id and n = (arg->>'n')::int; return ok; end if;
  end if;
  return gone;
end $$;
revoke all on function public._sl_calldone(text, text), public.staff_call(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.staff_call(text, text, jsonb) to anon;
