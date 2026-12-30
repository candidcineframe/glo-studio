-- Staff link: alerts on the phone while the app is closed. NOT on the live database until Vasanth runs it.
-- First: setup-staff-link.sql, then deploy supabase/functions/staff-alert (Verify JWT off). Then this script. Needs pg_net (already there, setup-v6.sql).
-- How it goes: a new chat message, emergency or leave request is saved -> the trigger below notes who and what kind (never the text) and wakes
-- staff-alert -> it asks staff_alert('take') which phones should ring and sends. Whatever goes wrong here can never stop the record from being saved.
-- Voice calls (setup-staff-calls.sql) ring through the same way: 'call' while it rings, 'missed' after it. setup-staff-claude.sql: 'claude', only on the owner's phones.
-- Safe to run twice. Undo: drop trigger "staff alert" on public.docs; update public.link_keys set pub = null;
insert into public.link_keys(id, url, apikey) values (1, 'https://ajwmbvwpyaojattengty.supabase.co/functions/v1/staff-alert', 'sb_publishable_Xh-OR3qS7L5ebuQOkIDHVw_vcOD1E3g')   -- the public key of config.js
  on conflict (id) do update set url = excluded.url, apikey = excluded.apikey;

create or replace function public._sl_wake() returns void language sql security definer set search_path = public as $$
  select net.http_post(url := url, body := '{}'::jsonb, headers := jsonb_build_object('content-type', 'application/json', 'apikey', apikey), timeout_milliseconds := 20000) from public.link_keys where id = 1 $$;
create or replace function public._sl_alert() returns trigger language plpgsql security definer set search_path = public as $$
declare kind text := case when new.coll = 'co/ccf/chat' then 'chat' when new.coll like '%/sos' then 'sos' else 'leave' end; m text := regexp_replace(new.path, '^.*[/~]', '');
begin
  if new.data->>'ch' = 'all~apps' then return null; end if;   -- App improvements never rings: the owner gets one short list instead
  if not exists (select 1 from public.link_push) or coalesce(new.data->>'ts', '') < public._sl_iso(now() - interval '2 hours') then return null; end if;   -- old records, for example a backup that is put back
  if kind = 'chat' and right(m, 1) = 's' and exists (select 1 from public.docs where path in ('co/gd/sos/' || left(m, -1), 'co/ccf/sos/' || left(m, -1))) then return null; end if;   -- the emergency itself already rings
  delete from public.link_alert where at < now() - interval '1 day';
  insert into public.link_alert(id, co, k, who, ch, imp) values (md5(new.path), case when kind = 'chat' then null else split_part(new.path, '/', 2) end, kind, coalesce(new.data->>'from', new.data->>'sid'), coalesce(new.data->>'ch', ''), coalesce(new.data->>'imp' = 'true', false)) on conflict (id) do nothing;
  perform public._sl_wake(); return null;
exception when others then raise warning 'staff alert: %', sqlerrm; return null;
end $$;
drop trigger if exists "staff alert" on public.docs;
create trigger "staff alert" after insert on public.docs for each row when (new.coll in ('co/ccf/chat', 'co/gd/sos', 'co/ccf/sos', 'co/gd/leaveask', 'co/ccf/leaveask')) execute function public._sl_alert();

-- only for the function staff-alert (service key)
create or replace function public.staff_alert(p_act text, p_arg jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public as $$
declare list jsonb;
begin
  if p_act = 'keys' then
    update public.link_keys set pub = p_arg->>'pub', priv = p_arg->>'priv' where id = 1 and pub is null and p_arg->>'pub' <> '';
    return (select jsonb_build_object('pub', pub, 'priv', priv) from public.link_keys where id = 1);
  elsif p_act = 'take' then
    with a as (update public.link_alert set sent = now() where sent is null and at > now() - case when k = 'call' then interval '20 seconds' else interval '15 minutes' end returning *),
      ph as (select s.endpoint, s.p256dh, s.auth, p.lang, c.co, me.id sid, me.role = 'owner' own from public.link_push s join public.link_phones p on p.id = s.phone and not p.off join public._sl_people(p.co) i on i.id = p.sid
        join (values ('gd'), ('ccf')) c(co) on c.co = p.co or i.role = 'owner' join lateral (select * from public._sl_people(c.co) q where case when c.co = p.co then q.id = p.sid else q.role = 'owner' end limit 1) me on true)
      select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'k', a.k, 'ch', a.ch, 'imp', a.imp, 'co', ph.co, 'lang', ph.lang, 'endpoint', ph.endpoint, 'p256dh', ph.p256dh, 'auth', ph.auth,
          'name', (select n.name from public._sl_people(ph.co) n where public._sl_cid(ph.co, n.id) = a.who limit 1)) order by a.at), '[]') into list
      from a join ph on case when a.k = 'chat' then public._sl_cid(ph.co, ph.sid) <> a.who and public._sl_mine(a.ch, ph.co, ph.sid) when a.k in ('call', 'missed') then a.co = ph.co and public._sl_cid(ph.co, ph.sid) <> a.who and public._sl_mine(a.ch, ph.co, ph.sid) else ph.own and a.co = ph.co end; return list;
  elsif p_act = 'gone' then delete from public.link_push where endpoint in (select jsonb_array_elements_text(p_arg->'list')); return '{"ok":true}'; end if;
  return '{"ok":false}';
end $$;
revoke all on function public._sl_wake(), public._sl_alert(), public.staff_alert(text, jsonb) from public, anon, authenticated;
grant execute on function public.staff_alert(text, jsonb) to service_role;
select public._sl_wake();   -- lets staff-alert make its keys now; the phones offer alerts a few seconds later
