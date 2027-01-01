-- Staff phone app: order from the suppliers (owner, voice, 31 Dec 2026: "Even on the phone also, they should able to order it").
-- NOT live. First: setup-staff-link.sql (live). Then the new way of keeping stock ticked in Stock > Links. Then this script. Safe to run twice.
-- What it does: one door, staff_order(token, act, arg), with the same phone secret and PIN rule as staff_link(). GLO DIGITAL only, and only the people
-- ticked in Settings > "Who places the orders" (nobody ticked = everybody; owner and accounts always). Until the new stock way is on, it answers "shut" and the phones show nothing.
-- It reads the parts of open orders that wait for a supplier, the extras for our shelf, the names of suppliers and stock items. No price, no customer name, no customer phone number.
-- It changes only: a part or an extra becomes "ordered", another supplier for something not ordered yet, a new extra, an extra taken off. Arriving stays in GLO Books, because stock is written there.
-- No new table, no existing rule changed. Undo: drop function public.staff_order(text, text, jsonb), public._sl_ordmay(text), public._sl_ordlist();
create or replace function public._sl_ordmay(p_sid text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((s.data->'stk'->>'on')::boolean, false) and exists (select 1 from public._sl_people('gd') p where p.id = p_sid and (p.role in ('owner', 'accountant')
    or jsonb_typeof(s.data->'outWho') is distinct from 'array' or jsonb_array_length(case when jsonb_typeof(s.data->'outWho') = 'array' then s.data->'outWho' else '[]' end) = 0 or s.data->'outWho' ? p_sid))
  from public.docs s where s.path = 'co/gd/cfg/settings' $$;
create or replace function public._sl_ordlist() returns jsonb language sql stable security definer set search_path = public as $$
  with p as (
    select o.id || '|' || (e->>'id') k, e, o.data->>'no' no, o.data->>'due' due, case when e->>'kind' = 'frame' and jsonb_typeof(o.data->'frame') = 'object' then
        (select jsonb_object_agg(f.key, f.value) from jsonb_each(o.data->'frame') f where f.key in ('model', 'glass', 'orient', 'stand', 'clip', 'note')) end fr, e->>'what' what, coalesce(e->>'ts', o.data->>'ts') ts
      from public._sl_list('co/gd/orders') o, jsonb_array_elements(case when jsonb_typeof(o.data->'ext') = 'array' then o.data->'ext' else '[]' end) e
      where o.data->>'status' not in ('cancelled', 'delivered')
    union all select 'shelf:' || m.id, m.data, '', '', case when coalesce(m.data->>'bord', '') <> '' then jsonb_build_object('model', m.data->>'bord') end, m.data->>'text', m.data->>'ts' from public._sl_list('co/gd/moves') m where m.data->>'type' = 'shelf')
  select jsonb_build_object('ok', true, 'studio', coalesce((select data->>'studio' from public.docs where path = 'co/gd/cfg/settings'), 'GLO DIGITAL'),
    'items', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'what', what, 'qty', coalesce(e->'qty', '1'), 'sup', coalesce(e->>'sup', ''), 'st', e->>'st', 'no', no, 'due', due, 'fr', fr, 'ordTs', e->>'ordTs', 'ordBy', e->>'ordBy', 'how', e->>'how') order by ts)
      from p where e->>'st' in ('todo', 'ordered') and coalesce(e->>'sup', '') <> 'stock'), '[]'),
    'sups', coalesce((select jsonb_agg(jsonb_build_object('id', s->>'id', 'name', s->>'name', 'wa', coalesce(nullif(s->>'wa', ''), s->>'phone', ''), 'out', coalesce(s->>'frame', s->>'out', '') = 'true') order by n)
      from public.docs d, jsonb_array_elements(d.data->'list') with ordinality x(s, n) where d.path = 'co/gd/cfg/suppliers'), '[]'),
    'mats', coalesce((select jsonb_agg(jsonb_build_object('id', m->>'id', 'name', m->>'name') order by n)
      from public.docs d, jsonb_array_elements(d.data->'list') with ordinality x(m, n) where d.path = 'co/gd/cfg/materials' and coalesce(m->>'same', '') = '' and coalesce(m->>'out', '') <> 'true'), '[]')) $$;
create or replace function public.staff_order(p_token text, p_act text, p_arg jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public as $$
declare a jsonb := coalesce(p_arg, '{}'); ph public.link_phones; me record; sid text; nowt text := public._sl_iso(now()); sup text := a->>'sup'; supn text; o record; e jsonb; x jsonb; i int; n int := 0; hit boolean; fr boolean; ex jsonb; ks jsonb; q int; txt text; how text := a->>'how'; note text := left(btrim(coalesce(a->>'note', '')), 120);
begin
  if length(a::text) > 40000 then return '{"ok":false,"error":"big"}'; end if;
  select * into ph from public.link_phones where token_hash = public._sl_hash(coalesce(p_token, '')) and not off;
  if ph.id is null then return '{"ok":false,"error":"phone"}'; end if;
  select * into me from public._sl_people(ph.co) where id = ph.sid; if me.id is null then return '{"ok":false,"error":"phone"}'; end if;
  if ph.pin_at is null or ph.pin_at < now() - interval '18 hours' or exists (select 1 from public.staff_pins s where s.co = ph.co and s.sid = ph.sid and s.must_change) then return '{"ok":false,"error":"pin"}'; end if;
  if me.role = 'owner' then select id into sid from public._sl_people('gd') where role = 'owner' limit 1; elsif ph.co = 'gd' then sid := ph.sid; end if;
  if sid is null or not coalesce(public._sl_ordmay(sid), false) then return '{"ok":false,"error":"shut"}'; end if;
  if p_act = 'list' then return public._sl_ordlist(); end if;
  if p_act = 'drop' then
    update public.docs set data = data || '{"st":"off"}', updated_at = now() where path = 'co/gd/moves/' || (a->>'id') and data->>'type' = 'shelf' and data->>'st' = 'todo';
    return public._sl_ordlist();
  end if;
  select s->>'name' into supn from public.docs d, jsonb_array_elements(d.data->'list') s where d.path = 'co/gd/cfg/suppliers' and s->>'id' = sup;
  if supn is null then return '{"ok":false,"error":"sup"}'; end if;
  if p_act = 'add' then                                                                                     -- extras for our shelf: the same record as addShelf() in out-orders.js
    if coalesce(a->>'id', '') !~ '^[A-Za-z0-9]{8,40}$' or jsonb_typeof(a->'lines') is distinct from 'array' or jsonb_array_length(a->'lines') not between 1 and 40 then return '{"ok":false,"error":"id"}'; end if;
    for x, i in select l, y from jsonb_array_elements(a->'lines') with ordinality z(l, y) loop
      if coalesce(x->>'qty', '') !~ '^[0-9]{1,5}$' or (x->>'qty')::int < 1 then return '{"ok":false,"error":"qty"}'; end if;
      txt := null; if coalesce(x->>'mat', '') <> '' then select m->>'name' into txt from public.docs d, jsonb_array_elements(d.data->'list') m where d.path = 'co/gd/cfg/materials' and m->>'id' = x->>'mat'; else txt := nullif(left(btrim(coalesce(x->>'text', '')), 120), ''); end if;
      if txt is null then return '{"ok":false,"error":"item"}'; end if;
      insert into public.docs(path, coll, ts, updated_at, data) values ('co/gd/moves/' || (a->>'id') || i, 'co/gd/moves', nowt, now(), jsonb_build_object('type', 'shelf', 'smat', nullif(x->>'mat', ''), 'text', txt,
        'bord', upper(regexp_replace(btrim(left(coalesce(x->>'bord', ''), 40)), '\s+', ' ', 'g')), 'qty', (x->>'qty')::int, 'sup', sup, 'st', 'todo', 'by', sid, 'ts', nowt)) on conflict (path) do nothing;
    end loop;
    return public._sl_ordlist();
  end if;
  ks := case when jsonb_typeof(a->'keys') = 'array' then a->'keys' else '[]' end;
  if p_act not in ('sup', 'place') or jsonb_array_length(ks) not between 1 and 200 then return '{"ok":false,"error":"act"}'; end if;
  if p_act = 'place' and coalesce(how, '') not in ('wa', 'msg') then return '{"ok":false,"error":"how"}'; end if;   -- the message always goes from the app
  ex := case when p_act = 'sup' then jsonb_build_object('sup', sup) else jsonb_build_object('sup', sup, 'st', 'ordered', 'ordTs', nowt, 'ordBy', sid, 'how', how) || case when note <> '' then jsonb_build_object('ordNote', note) else '{}' end end;
  for o in select d.path, d.data from public.docs d where d.path in (select distinct 'co/gd/orders/' || split_part(k, '|', 1) from jsonb_array_elements_text(ks) k where k not like 'shelf:%') order by d.path for update loop
    hit := false; fr := false; e := '[]';
    for x in select l from jsonb_array_elements(case when jsonb_typeof(o.data->'ext') = 'array' then o.data->'ext' else '[]' end) l loop
      if x->>'st' = 'todo' and coalesce(x->>'sup', '') <> 'stock' and ks ? (substr(o.path, 14) || '|' || (x->>'id')) then x := (x - 'tried' - 'auto') || ex; hit := true; fr := fr or x->>'kind' = 'frame'; n := n + 1; end if;
      e := e || jsonb_build_array(x);
    end loop;
    if hit then update public.docs set updated_at = now(), data = o.data || jsonb_build_object('ext', e, 'log', coalesce(o.data->'log', '[]') || jsonb_build_array(jsonb_build_object('ts', nowt, 's', o.data->>'status', 'by', sid,
        'note', case when p_act = 'sup' then 'supplier changed to ' || supn else 'ordered from ' || supn || case how when 'wa' then ' · WhatsApp' else ' · copied message' end || case when note <> '' then ' · ' || note else '' end end || ' (staff phone)')))
        || case when fr and jsonb_typeof(o.data->'frame') = 'object' then jsonb_build_object('frame', (o.data->'frame') || jsonb_build_object('supplier', sup, 'src', '')) else '{}' end where path = o.path; end if;
  end loop;
  update public.docs d set data = d.data || ex, updated_at = now() where d.coll = 'co/gd/moves' and d.path in (select 'co/gd/moves/' || substr(k, 7) from jsonb_array_elements_text(ks) k where k like 'shelf:%') and d.data->>'type' = 'shelf' and d.data->>'st' = 'todo';
  get diagnostics i = row_count; n := n + i;
  if n = 0 then return public._sl_ordlist() || '{"ok":false,"error":"gone"}'; end if;                         -- somebody else ordered it in between
  return public._sl_ordlist() || jsonb_build_object('n', n);
end $$;
revoke all on function public._sl_ordmay(text), public._sl_ordlist(), public.staff_order(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.staff_order(text, text, jsonb) to anon;
