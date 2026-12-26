-- GLO Books · Customer iPad at the counter (26 Dec 2026). Run in the Supabase SQL editor (empty the box first). Safe to run twice.
-- Needs setup-pin.sql and setup-staff-link.sql (for _pin_is_owner and _sl_hash). Changes no existing table, rule or record.
-- The iPad has no sign-in. It holds one long key, given once for an 8-number code that only the owner can make, and it can only call kiosk_ipad().
-- That function reads the price list and writes orders waiting for the counter (co/gd/ipad/<id>). It never gives back a customer, a bill, a name or points.
-- One thing it does say for a typed number: whether the feedback discount of that number (setup-feedback.sql) is still open, its per cent and its limit. An order here is not a bill: the counter opens it, takes the money and bills it as always.
-- Switched off until the owner ticks it in Settings, Staff & counter (co/gd/cfg/settings → ipad.on).
-- Undo: drop function public.kiosk_ipad(text, text, jsonb), public.kiosk_ipad_code(), public.kiosk_ipad_off(), public._ipad_app(jsonb, jsonb), public._ipad_gift(text, jsonb), public._ipad_lines(jsonb), public._ipad_menu();
--   drop table public.ipad_device, public.ipad_code, public.ipad_try; delete from public.docs where coll = 'co/gd/ipad' or path in ('co/gd/live/ipad', 'co/gd/live/ipadnow');

create table if not exists public.ipad_device(key_hash text primary key, made timestamptz not null default now(), seen timestamptz not null default now());
create table if not exists public.ipad_code(code_hash text primary key, until timestamptz not null);
create table if not exists public.ipad_try(ts timestamptz not null default now());
alter table public.ipad_device enable row level security; alter table public.ipad_code enable row level security; alter table public.ipad_try enable row level security;
revoke all on public.ipad_device, public.ipad_code, public.ipad_try from public, anon, authenticated;

-- what a customer may see: name, price, group, the shop's WhatsApp number and which frame borders are out of stock. Never cost, stock or who added it
create or replace function public._ipad_menu() returns jsonb
language sql stable security definer set search_path = public as $$
  with st as (select data d from docs where path = 'co/gd/cfg/settings'),
  it as (select x, n from docs, jsonb_array_elements(data->'list') with ordinality t(x, n) where path = 'co/gd/cfg/items'
      and coalesce(x->>'hidden', '') <> 'true' and not coalesce((select d->'ipad'->'hide' from st), '[]') ? (x->>'id')
      and (case when x->>'price' ~ '^\d+(\.\d+)?$' then (x->>'price')::numeric else 0 end > 0 or x->>'variable' = 'true')),
  sold as (select l->>'iid' id, count(*) c from docs, jsonb_array_elements(case when jsonb_typeof(data->'lines') = 'array' then data->'lines' else '[]' end) l
      where coll = 'co/gd/orders' and data->>'status' <> 'cancelled' and data->>'ts' > to_char(now() - interval '45 days', 'YYYY-MM-DD') group by 1)
  select jsonb_build_object('studio', (select d->>'studio' from st), 'wa', (select d->>'whatsapp' from st), 'out', (select d->'borderOut' from st), 'groups', coalesce((select d->'groups' from st), '[]'),
    'items', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', x->>'id', 'name', x->>'name', 'tn', nullif(x->>'tn', ''), 'cat', x->>'cat', 'kind', x->>'kind', 'ord', x->'ord',
      'price', case when x->>'variable' = 'true' then null else x->'price' end,
      'form', case when x->>'form' in ('passport', 'nic') then x->>'form' end, 'gov', case when coalesce(x->>'gov', 'false') not in ('false', '') then true end,   -- no feedback discount on it
      'plus', (select jsonb_strip_nulls(jsonb_build_object('name', y->>'name', 'price', y->'price', 'gov', case when coalesce(y->>'gov', 'false') not in ('false', '') then true end)) from docs d2, jsonb_array_elements(d2.data->'list') y where d2.path = 'co/gd/cfg/items' and y->>'id' = x->>'addWith' and y->>'price' ~ '^\d+(\.\d+)?$'))) order by n) from it), '[]'),
    'top', coalesce((select jsonb_agg(id order by c desc) from (select s.id, s.c from sold s join it on it.x->>'id' = s.id order by s.c desc limit 40) q), '[]')) $$;

-- the customer's lines, with the name and price from the price list, never from the iPad.
-- A frame also has a note (border, which way round): letters, numbers and , . - only; the same service with another note is another line
create or replace function public._ipad_lines(p jsonb) returns jsonb
language sql stable security definer set search_path = public as $$
  with i as (select x from jsonb_array_elements(public._ipad_menu()->'items') x),
  m as (select x from i union all select jsonb_build_object('id', 'custom-' || k, 'name', initcap(k) || ' frame, custom size') from unnest(array['glass', 'duro']) k   -- another size: no price, the counter says it
    where exists (select 1 from i where x->>'kind' = 'frame' and x->>'name' ~* ('^' || k || ' frame \d'))),
  l as (select e->>'id' id, trim(left(regexp_replace(coalesce(e->>'note', ''), '[^A-Za-z0-9 ,.-]', '', 'g'), 80)) nt, least(500, sum((e->>'qty')::int)) q, min(n) n
    from jsonb_array_elements(case when jsonb_typeof(p) = 'array' then p else '[]' end) with ordinality t(e, n) where e->>'qty' ~ '^[1-9]\d{0,2}$' and n <= 60 group by 1, 2)
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('iid', l.id, 'name', m.x->>'name', 'price', m.x->'price', 'qty', l.q, 'note', nullif(l.nt, ''), 'plus', m.x->'plus'->'price')) order by l.n), '[]') from l join m on m.x->>'id' = l.id $$;

-- passport and NIC: how the customer wants to give the details, and the details typed on the iPad, one set for each person of a family. Only the fields of form.html, plain and short;
-- they go to the counter with the order, are never given back to an iPad, and leave the iPad order when it is billed or after 2 days
create or replace function public._ipad_app(p jsonb, ln jsonb) returns jsonb
language sql stable security definer set search_path = public as $$
  with k as (select distinct m->>'form' f from jsonb_array_elements(_ipad_menu()->'items') m join jsonb_array_elements(ln) l on l->>'iid' = m->>'id' where m ? 'form'),
  a as (select f, p->f->>'via' via, (select jsonb_agg(c order by n) from (select n, (select jsonb_object_agg(e.key, left(trim(regexp_replace(e.value, '[[:cntrl:]<>]', ' ', 'g')), 300)) from jsonb_each_text(case when jsonb_typeof(x) = 'object' then x else '{}' end) e
        where e.key in ('appType', 'fullName', 'currentId', 'dob', 'gender', 'address', 'tel', 'nameInit', 'child', 'guardian', 'relation')) c
      from jsonb_array_elements(case when jsonb_typeof(p->f->'people') = 'array' then p->f->'people' else '[]' end) with ordinality t(x, n) where n <= 8) q where c is not null) pl from k)
  select jsonb_object_agg(f, jsonb_strip_nulls(jsonb_build_object('via', case when via = 'counter' and pl is not null then 'counter' else 'whatsapp' end, 'people', pl))) from a $$;

-- the feedback discount of this number, worked out as cartVch() in app.js does it: per cent of everything but the government items, up to the limit, once, until its last day.
-- Only shown and written on the iPad order. The counter's bill takes it off and marks it used
create or replace function public._ipad_gift(ph text, ln jsonb) returns jsonb
language sql stable security definer set search_path = public as $$
  with v as (select case when data->'voucher'->>'pct' ~ '^\d{1,2}(\.\d+)?$' then (data->'voucher'->>'pct')::numeric else 0 end pct,
      coalesce(nullif(case when data->'voucher'->>'cap' ~ '^\d+(\.\d+)?$' then (data->'voucher'->>'cap')::numeric end, 0), 500) cap from docs
    where path = 'co/gd/customers/' || regexp_replace(ph, '\D', '', 'g') and length(regexp_replace(ph, '\D', '', 'g')) >= 9
      and coalesce(data->'voucher'->>'used', 'false') = 'false' and data->'voucher'->>'until' >= to_char(now() at time zone 'Asia/Colombo', 'YYYY-MM-DD')),
  s as (select coalesce(sum(case when m->'gov' = 'true' then 0 else coalesce((l->>'price')::numeric, 0) * (l->>'qty')::int end + case when m->'plus'->'gov' = 'true' then 0 else coalesce((l->>'plus')::numeric, 0) end), 0) el
    from jsonb_array_elements(ln) l left join jsonb_array_elements(_ipad_menu()->'items') m on m->>'id' = l->>'iid')
  select jsonb_build_object('pct', pct, 'cap', cap, 'amt', least(cap, round(el * pct / 100))) from v, s where pct > 0 $$;

create or replace function public.kiosk_ipad(p_key text, p_act text, p_arg jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare st jsonb; k text; ln jsonb; ph text; ex jsonb; no int; tot numeric; rid text; step text; nowd jsonb; nxt jsonb; ctl jsonb; gf jsonb;
  today text := to_char(now() at time zone 'Asia/Colombo', 'YYYY-MM-DD'); at text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  p_arg := coalesce(p_arg, '{}');
  if length(p_arg::text) > 20000 then return '{"error":"big"}'; end if;
  select data->'ipad' into st from docs where path = 'co/gd/cfg/settings';
  if p_act = 'join' then
    delete from ipad_try where ts < now() - interval '1 day';
    if (select count(*) from ipad_try where ts > now() - interval '15 minutes') >= 10 then return '{"error":"wait"}'; end if;
    delete from ipad_code where code_hash = _sl_hash('ipad|' || coalesce(p_arg->>'code', '')) and until > now();
    if not found then insert into ipad_try default values; return '{"error":"code"}'; end if;
    k := encode(gen_random_bytes(24), 'hex'); insert into ipad_device(key_hash) values (_sl_hash(k));
    return jsonb_build_object('key', k);
  end if;
  update ipad_device set seen = now() where key_hash = _sl_hash(coalesce(p_key, '')) and seen < now() - interval '1 minute';
  if not found and not exists (select 1 from ipad_device where key_hash = _sl_hash(coalesce(p_key, ''))) then return '{"error":"key"}'; end if;
  if coalesce(st->>'on', '') <> 'true' then return '{"error":"off"}'; end if;

  if p_act = 'menu' then return _ipad_menu(); end if;

  ph := left(regexp_replace(coalesce(p_arg->>'phone', ''), '[^0-9+]', '', 'g'), 16);
  if p_act = 'state' then
    -- what the iPad is doing, for the staff screen; written only when it changed, or every 2 minutes as a sign of life
    step := case when p_arg->>'step' in ('sleep', 'start', 'phone', 'shop', 'check', 'done') then p_arg->>'step' else 'start' end;
    ln := case when step in ('shop', 'check') then _ipad_lines(p_arg->'lines') else '[]' end;
    if step not in ('shop', 'check') then ph := ''; end if;
    if step in ('shop', 'check') and ph <> '' then gf := _ipad_gift(ph, ln); end if;
    select data into nowd from docs where path = 'co/gd/live/ipadnow';
    nxt := jsonb_build_object('step', step, 'phone', ph, 'lines', ln, 'lang', case when p_arg->>'lang' in ('ta', 'si') then p_arg->>'lang' else 'en' end, 'help', p_arg->>'help' = 'true') || jsonb_strip_nulls(jsonb_build_object('vch', gf));
    if nowd is null or nowd - 'ts' <> nxt or (nowd->>'ts')::timestamptz < now() - interval '2 minutes' then
      insert into docs(path, coll, data, ts, updated_at) values ('co/gd/live/ipadnow', 'co/gd/live', nxt || jsonb_build_object('ts', at), at, now())
        on conflict (path) do update set data = excluded.data, ts = excluded.ts, updated_at = now();
    end if;
    select data into ctl from docs where path = 'co/gd/live/ipad';
    return jsonb_build_object('st', coalesce(ctl->>'st', 'on'), 'hello', ctl->>'hello', 'take', ctl->>'take', 'helped', ctl->>'helped', 'msg', ctl->'msg', 'gift', gf - 'amt',
      'v', (select max(updated_at) from docs where path in ('co/gd/cfg/items', 'co/gd/cfg/settings')));
  end if;

  if p_act = 'order' then
    rid := p_arg->>'rid';
    if coalesce(rid, '') !~ '^[a-z0-9]{12,40}$' then return '{"error":"rid"}'; end if;
    perform pg_advisory_xact_lock(hashtextextended('gd ipad order', 0));
    select data into ex from docs where path = 'co/gd/ipad/' || rid;             -- sent twice because the answer got lost: the same order
    if ex is not null then return jsonb_strip_nulls(jsonb_build_object('no', ex->'no', 'total', ex->'total', 'off', ex->'vch'->'amt')); end if;
    if (select data->>'st' from docs where path = 'co/gd/live/ipad') = 'stop' then return '{"error":"stop"}'; end if;
    if ph <> '' and length(regexp_replace(ph, '\D', '', 'g')) not between 9 and 15 then return '{"error":"phone"}'; end if;
    ln := _ipad_lines(p_arg->'lines');
    if jsonb_array_length(ln) = 0 then return '{"error":"empty"}'; end if;
    if (select count(*) from docs where coll = 'co/gd/ipad' and updated_at > now() - interval '1 hour') >= 80 then return '{"error":"many"}'; end if;
    select coalesce(max((data->>'no')::int), 0) + 1 into no from docs where coll = 'co/gd/ipad' and data->>'day' = today;
    update docs set data = data - 'app' where coll = 'co/gd/ipad' and data ? 'app' and updated_at < now() - interval '2 days';
    select sum((e->>'price')::numeric * (e->>'qty')::int + coalesce((e->>'plus')::numeric, 0)) into tot from jsonb_array_elements(ln) e;
    if ph <> '' then gf := _ipad_gift(ph, ln); end if;
    if coalesce((gf->>'amt')::numeric, 0) <= 0 then gf := null; end if;
    tot := coalesce(tot, 0) - coalesce((gf->>'amt')::numeric, 0);
    insert into docs(path, coll, data, ts, updated_at) values ('co/gd/ipad/' || rid, 'co/gd/ipad', jsonb_build_object('no', no, 'day', today, 'ts', at, 'st', 'new', 'phone', ph,
      'name', left(trim(regexp_replace(coalesce(p_arg->>'name', ''), '[[:cntrl:]<>]', '', 'g')), 60), 'lang', case when p_arg->>'lang' in ('ta', 'si') then p_arg->>'lang' else 'en' end,
      'lines', ln, 'total', tot) || jsonb_strip_nulls(jsonb_build_object('vch', gf, 'pay', case when p_arg->>'pay' in ('Cash', 'Card') then p_arg->>'pay' end, 'app', _ipad_app(coalesce(p_arg->'app', '{}'), ln))), at, now());
    return jsonb_strip_nulls(jsonb_build_object('no', no, 'total', tot, 'off', gf->'amt'));
  end if;
  return '{"error":"act"}';
end $$;

-- the owner makes the code that connects an iPad (works once, 24 hours), and can disconnect every iPad at once
create or replace function public.kiosk_ipad_code() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare t text;
begin
  if not _pin_is_owner() then raise exception 'only the owner' using errcode = '42501'; end if;
  t := lpad((('x' || encode(gen_random_bytes(6), 'hex'))::bit(48)::bigint % 100000000)::text, 8, '0');
  delete from ipad_code where true; insert into ipad_code values (_sl_hash('ipad|' || t), now() + interval '24 hours'); return t;
end $$;
create or replace function public.kiosk_ipad_off() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not _pin_is_owner() then raise exception 'only the owner' using errcode = '42501'; end if;
  delete from ipad_code where true; delete from ipad_device where true; get diagnostics n = row_count; return n;
end $$;

revoke all on function public._ipad_menu(), public._ipad_lines(jsonb), public._ipad_app(jsonb, jsonb), public._ipad_gift(text, jsonb), public.kiosk_ipad(text, text, jsonb), public.kiosk_ipad_code(), public.kiosk_ipad_off() from public, anon, authenticated;
grant execute on function public.kiosk_ipad(text, text, jsonb) to anon, authenticated;
grant execute on function public.kiosk_ipad_code(), public.kiosk_ipad_off() to authenticated;
