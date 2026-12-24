-- GLO Digital album gallery: the customer chooses the album photos and accepts the album pages on a link in the bill.
-- Run after setup-ai-studio.sql. Safe to run again. Everything is kept apart from the Candid Cine Frame gallery: own tables, own file store.
--
-- How it is protected:
--   * Nobody reads or writes these tables directly. Everything goes through the functions below.
--   * A customer never signs in. The long secret code in their link opens one album and nothing else, and they can only
--     heart a photo, leave a note on a page, send, and accept. The price they accept is the one staff typed for that round.
--   * Staff functions need a PIN sign-in of GLO DIGITAL (or the owner). Candid Cine Frame's team is refused.
-- An album job is a bill (co/gd/orders/<id>) with an "album" object: {g: secret code, planned: sheets, sheets, st, ...}.
-- st: new (no photos yet) · pick (customer is choosing) · picked · check (customer checks the pages) · changes · ok · print

create table if not exists public.glo_album (
  g text primary key check (g ~ '^[a-z0-9]{20,64}$'), oid text not null, state jsonb not null default '{}', updated_at timestamptz not null default now());
create table if not exists public.glo_album_item (
  id bigint generated always as identity primary key, g text not null references public.glo_album(g) on delete cascade, uid text not null,
  kind text not null check (kind in ('photo', 'page')), name text not null, section text, path text, thumb text, w int, h int, bytes bigint not null default 0,
  sort int not null default 0, round int not null default 0, off boolean not null default false, by text, at timestamptz not null default now(), unique (g, uid));
create index if not exists glo_album_item_g on public.glo_album_item (g, kind, sort);
create table if not exists public.glo_album_pick (
  g text not null references public.glo_album(g) on delete cascade, item_id bigint not null references public.glo_album_item(id) on delete cascade,
  at timestamptz not null default now(), primary key (g, item_id));
create table if not exists public.glo_album_note (
  id bigint generated always as identity primary key, g text not null references public.glo_album(g) on delete cascade,
  item_id bigint not null references public.glo_album_item(id) on delete cascade, x numeric, y numeric, body text not null,
  round int not null, done boolean not null default false, at timestamptz not null default now());
create index if not exists glo_album_note_g on public.glo_album_note (g, round);
do $$ declare t text; begin foreach t in array array['glo_album', 'glo_album_item', 'glo_album_pick', 'glo_album_note'] loop
  execute format('alter table public.%I enable row level security', t);
  execute format('revoke all on public.%I from public, anon, authenticated', t);
end loop; end $$;
create index if not exists docs_album_g on public.docs ((data->'album'->>'g')) where coll = 'co/gd/orders' and data ? 'album';

create or replace function public._album_ts() returns text language sql stable set search_path = pg_catalog as $$
  select to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') $$;

-- the GLO person signed in with a PIN here ('owner' for the owner), or null
create or replace function public._album_who() returns text language sql stable security definer set search_path = public as $$
  select case when split_part(public.pin_who(), '|', 1) = 'owner' then 'owner' else (select s.sid from public._desk_me() s where s.co = 'gd') end $$;

-- the album of a code, locked for a change; it is made the first time it is needed. Null when no open bill has this code.
create or replace function public._album_row(p_g text) returns public.glo_album
language plpgsql security definer set search_path = public as $$
declare r public.glo_album; o text;
begin
  if coalesce(p_g, '') !~ '^[a-z0-9]{20,64}$' then return null; end if;
  select split_part(path, '/', 4) into o from public.docs where coll = 'co/gd/orders' and data ? 'album' and data->'album'->>'g' = p_g and data->>'status' <> 'cancelled' limit 1;
  if o is null then return null; end if;
  insert into public.glo_album(g, oid) values (p_g, o) on conflict (g) do nothing;
  select * into r from public.glo_album where g = p_g for update;
  return r;
end $$;

-- what the bill becomes with this album price (each). Discount per cent goes with it; vouchers and points stay as they were.
create or replace function public._album_bill(d jsonb, p_price numeric) returns jsonb
language sql immutable set search_path = pg_catalog as $$
  with l as (select coalesce(jsonb_agg(case when e->>'album' = 'true' and p_price is not null then e || jsonb_build_object('price', p_price) else e end order by n), '[]') lines
      from jsonb_array_elements(coalesce(d->'lines', '[]')) with ordinality x(e, n)),
    s as (select l.lines, (select coalesce(sum(case when e->>'free' = 'true' then 0 else coalesce(nullif(e->>'price', '')::numeric, 0) * coalesce(nullif(e->>'qty', '')::numeric, 1) end), 0) from jsonb_array_elements(l.lines) e) sub,
      (select coalesce(sum(coalesce(nullif(e->>'price', '')::numeric, 0) * coalesce(nullif(e->>'qty', '')::numeric, 1)), 0) from jsonb_array_elements(l.lines) e where e->>'album' = 'true') album from l),
    t as (select s.*, case when jsonb_typeof(d->'disc') = 'object' then round(s.sub * least(100, coalesce((d->'disc'->>'pct')::numeric, 0)) / 100) else 0 end disc from s),
    u as (select t.*, greatest(0, t.sub - t.disc - coalesce((d->'vch'->>'amt')::numeric, 0) - coalesce((d->'pts'->>'amt')::numeric, 0)) total,
      (select coalesce(sum((p->>'amt')::numeric), 0) from jsonb_array_elements(case when jsonb_typeof(d->'pays') = 'array' then d->'pays' else '[]' end) p where p->>'pending' is distinct from 'true') paid from t)
  select jsonb_build_object('lines', lines, 'sub', sub, 'disc', disc, 'album', album, 'total', total, 'paid', paid) from u $$;

-- writes the album's place in the work on the bill, with a line in the bill's history
create or replace function public._album_bill_set(p_oid text, p_album jsonb, p_ch jsonb, p_status text, p_by text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.docs set data = data || coalesce(p_ch, '{}') || jsonb_build_object(
      'album', (data->'album') || p_album || jsonb_build_object('stTs', public._album_ts()),
      'status', case when p_status is not null and data->>'status' in ('new', 'progress', 'approval', 'selection') then p_status else data->>'status' end,
      'log', coalesce(data->'log', '[]') || jsonb_build_array(jsonb_build_object('ts', public._album_ts(), 's',
        case when p_status is not null and data->>'status' in ('new', 'progress', 'approval', 'selection') then p_status else data->>'status' end, 'by', p_by, 'note', p_note))),
    updated_at = clock_timestamp()
  where path = 'co/gd/orders/' || p_oid;
end $$;

-- ===== The customer (no sign-in) =====
create or replace function public.album_open(p_g text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.glo_album; d jsonb; a jsonb; rnd int; out_ boolean;
begin
  if coalesce(p_g, '') !~ '^[a-z0-9]{20,64}$' then return null; end if;
  select data into d from public.docs where coll = 'co/gd/orders' and data ? 'album' and data->'album'->>'g' = p_g and data->>'status' <> 'cancelled' limit 1;
  if d is null then return null; end if;
  select * into r from public.glo_album where g = p_g;
  if r.state->>'closed' is not null then return jsonb_build_object('closed', true); end if;
  a := coalesce(r.state->'album', '{}'); rnd := coalesce((a->>'round')::int, 0); out_ := a->>'out' is not null;
  return jsonb_build_object('no', d->>'no', 'name', coalesce(d->>'name', ''), 'lang', coalesce(d->>'lang', 'en'), 'planned', d->'album'->'planned', 'st', coalesce(d->'album'->>'st', 'new'),
    'photos', coalesce(r.state->'photos', '{}') - 'by',
    'album', case when out_ then (a - 'by') || jsonb_build_object('bill', public._album_bill(d, nullif(a->>'price', '')::numeric) - 'lines' - 'sub') else '{}' end,
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'kind', i.kind, 'name', i.name, 'section', i.section, 'path', i.path, 'thumb', i.thumb, 'w', i.w, 'h', i.h) order by i.sort, i.id)
      from public.glo_album_item i where i.g = p_g and not i.off and i.path is not null
        and ((i.kind = 'photo' and r.state->'photos'->>'ready' is not null) or (i.kind = 'page' and out_ and i.round = rnd))), '[]'),
    'picks', coalesce((select jsonb_agg(p.item_id) from public.glo_album_pick p join public.glo_album_item i on i.id = p.item_id and not i.off where p.g = p_g), '[]'),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'item', n.item_id, 'x', n.x, 'y', n.y, 'body', n.body, 'round', n.round, 'done', n.done) order by n.id)
      from public.glo_album_note n join public.glo_album_item i on i.id = n.item_id and not i.off and i.round = rnd where n.g = p_g and out_), '[]'));      -- also notes of earlier rounds, on pages that stayed
end $$;

create or replace function public.album_pick(p_g text, p_item bigint, p_on boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.glo_album := public._album_row(p_g);
begin
  if r.g is null or r.state->>'closed' is not null then return jsonb_build_object('ok', false, 'error', 'closed'); end if;
  if r.state->'photos'->>'ready' is null or r.state->'photos'->>'sent' is not null then return jsonb_build_object('ok', false, 'error', 'sent'); end if;
  if not exists (select 1 from public.glo_album_item where id = p_item and g = p_g and kind = 'photo' and not off) then return jsonb_build_object('ok', false, 'error', 'photo'); end if;
  if p_on then insert into public.glo_album_pick(g, item_id) values (p_g, p_item) on conflict do nothing;
  else delete from public.glo_album_pick where g = p_g and item_id = p_item; end if;
  return jsonb_build_object('ok', true, 'n', (select count(*) from public.glo_album_pick p join public.glo_album_item i on i.id = p.item_id and not i.off where p.g = p_g));
end $$;

create or replace function public.album_note(p_g text, p_item bigint, p_x numeric, p_y numeric, p_body text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.glo_album := public._album_row(p_g); a jsonb; n bigint; b text := btrim(coalesce(p_body, ''));
begin
  if r.g is null or r.state->>'closed' is not null then return jsonb_build_object('ok', false, 'error', 'closed'); end if;
  a := coalesce(r.state->'album', '{}');
  if a->>'out' is null or a->>'sent' is not null then return jsonb_build_object('ok', false, 'error', 'sent'); end if;
  if length(b) not between 1 and 500 or (select count(*) from public.glo_album_note where g = p_g) >= 500 then return jsonb_build_object('ok', false, 'error', 'note'); end if;
  if not exists (select 1 from public.glo_album_item where id = p_item and g = p_g and kind = 'page' and not off and round = (a->>'round')::int) then return jsonb_build_object('ok', false, 'error', 'page'); end if;
  insert into public.glo_album_note(g, item_id, x, y, body, round) values (p_g, p_item, case when p_x is null or p_y is null then null else least(100, greatest(0, p_x)) end, case when p_x is null or p_y is null then null else least(100, greatest(0, p_y)) end, b, (a->>'round')::int) returning id into n;
  return jsonb_build_object('ok', true, 'id', n);
end $$;

create or replace function public.album_note_del(p_g text, p_note bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.glo_album := public._album_row(p_g);
begin
  if r.g is null or r.state->>'closed' is not null or r.state->'album'->>'sent' is not null then return jsonb_build_object('ok', false, 'error', 'sent'); end if;
  delete from public.glo_album_note where id = p_note and g = p_g and round = (r.state->'album'->>'round')::int;
  return jsonb_build_object('ok', found);
end $$;

-- 'photos' = my photos are chosen · 'changes' = please change the pages · 'ok' = I accept these pages, sheets and price.
-- p_round is the round the customer has on the screen: an older screen can't accept a newer price.
create or replace function public.album_send(p_g text, p_what text, p_round int default 0) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.glo_album := public._album_row(p_g); s jsonb; a jsonb; n int; d jsonb; b jsonb; old jsonb; ts text := public._album_ts(); note text;
begin
  if r.g is null or r.state->>'closed' is not null then return jsonb_build_object('ok', false, 'error', 'closed'); end if;
  s := r.state; a := coalesce(s->'album', '{}');
  if p_what = 'photos' then
    if s->'photos'->>'ready' is null then return jsonb_build_object('ok', false, 'error', 'sent'); end if;
    if s->'photos'->>'sent' is not null then return jsonb_build_object('ok', true); end if;
    select count(*) into n from public.glo_album_pick p join public.glo_album_item i on i.id = p.item_id and not i.off where p.g = p_g;
    if n = 0 then return jsonb_build_object('ok', false, 'error', 'none'); end if;
    s := jsonb_set(s, '{photos}', (s->'photos') || jsonb_build_object('sent', ts, 'count', n));
    perform public._album_bill_set(r.oid, jsonb_build_object('st', 'picked', 'picks', n), null, 'progress', 'customer', 'album: customer chose ' || n || ' photos');
  elsif p_what in ('ok', 'changes') then
    if a->>'out' is null or p_round is distinct from (a->>'round')::int then return jsonb_build_object('ok', false, 'error', 'round'); end if;
    if a->>'sent' is not null then return jsonb_build_object('ok', a->>'ok' is not null = (p_what = 'ok'), 'error', 'sent'); end if;
    select count(*) into n from public.glo_album_note where g = p_g and round = (a->>'round')::int;
    if p_what = 'changes' and n = 0 then return jsonb_build_object('ok', false, 'error', 'none'); end if;
    s := jsonb_set(s, '{album}', a || jsonb_build_object('sent', ts, 'notes', n) || case when p_what = 'ok' then jsonb_build_object('ok', ts) else '{}' end);
    if p_what = 'changes' then
      perform public._album_bill_set(r.oid, jsonb_build_object('st', 'changes', 'notes', n), null, 'progress', 'customer', 'album: customer asked for changes (' || n || ')');
    else
      select data into d from public.docs where path = 'co/gd/orders/' || r.oid for update;
      old := public._album_bill(d, null); b := public._album_bill(d, nullif(a->>'price', '')::numeric);
      note := 'album: customer accepted ' || (a->>'sheets') || ' sheets' || case when b->'total' <> old->'total' then ' · bill ' || (old->>'total') || ' → ' || (b->>'total') else '' end;
      perform public._album_bill_set(r.oid, jsonb_build_object('st', 'ok', 'sheets', a->'sheets', 'okTs', ts),
        case when b->'total' <> old->'total' or b->'album' <> old->'album' then jsonb_build_object('lines', b->'lines', 'sub', b->'sub', 'total', b->'total')
          || case when jsonb_typeof(d->'disc') = 'object' then jsonb_build_object('disc', (d->'disc') || jsonb_build_object('amt', b->'disc')) else '{}' end end,
        'progress', 'customer', note);
    end if;
  else return jsonb_build_object('ok', false, 'error', 'what'); end if;
  update public.glo_album set state = s, updated_at = now() where g = p_g;
  return jsonb_build_object('ok', true);
end $$;

-- ===== Staff (Management app and AI Studio) =====
-- Every album of the last p_days days, with its place in the work. Never a price, a phone number or a payment.
create or replace function public.album_list(p_days int default 200) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me text := public._album_who();
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  return jsonb_build_object('ok', true, 'me', me, 'jobs', coalesce((select jsonb_agg(jsonb_build_object('id', 'gd:' || x.oid, 'g', x.g, 'no', x.d->>'no', 'name', coalesce(x.d->>'name', ''), 'status', x.d->>'status',
      'st', coalesce(x.d->'album'->>'st', 'new'), 'planned', x.d->'album'->'planned', 'sheets', x.d->'album'->'sheets', 'due', x.d->>'due', 'details', coalesce(x.d->>'details', ''), 'who', x.d->>'assignee', 'whoName', public._desk_name(x.d->>'assignee'),
      'photos', (select count(*) from public.glo_album_item i where i.g = x.g and i.kind = 'photo' and not i.off),
      'picks', (select count(*) from public.glo_album_pick p join public.glo_album_item i on i.id = p.item_id and not i.off where p.g = x.g), 'state', coalesce(a.state, '{}') #- '{album,price}',
      'folders', (select coalesce(jsonb_agg(jsonb_build_object('device', f.device, 'path', f.path) order by f.at desc), '[]') from public.job_folders f where f.job = 'gd:' || x.oid),
      'live', (select coalesce(jsonb_agg(public._desk_name(w.sid) order by w.since), '[]') from public.work_live w where w.job = 'gd:' || x.oid and w.since > now() - interval '18 hours')) order by x.d->>'due')
    from (select split_part(path, '/', 4) oid, data d, data->'album'->>'g' g from public.docs where coll = 'co/gd/orders' and data ? 'album' and data->>'status' <> 'cancelled'
      and data->>'ts' >= to_char(now() - make_interval(days => least(greatest(p_days, 1), 800)), 'YYYY-MM-DD')) x left join public.glo_album a on a.g = x.g), '[]'));
end $$;

create or replace function public.album_get(p_g text, p_src text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.glo_album;
begin
  if public._album_who() is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  r := public._album_row(p_g); if r.g is null then return jsonb_build_object('ok', false, 'error', 'album'); end if;
  return jsonb_build_object('ok', true, 'job', 'gd:' || r.oid, 'state', case when p_src = 'aistudio' then r.state #- '{album,price}' else r.state end,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'uid', i.uid, 'kind', i.kind, 'name', i.name, 'section', i.section, 'path', i.path, 'thumb', i.thumb, 'round', i.round, 'off', i.off, 'sort', i.sort) order by i.sort, i.id), '[]') from public.glo_album_item i where i.g = p_g),
    'picks', (select coalesce(jsonb_agg(p.item_id), '[]') from public.glo_album_pick p where p.g = p_g),
    'notes', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'item', n.item_id, 'x', n.x, 'y', n.y, 'body', n.body, 'round', n.round, 'done', n.done) order by n.id), '[]') from public.glo_album_note n where n.g = p_g));
end $$;

-- adds files of an album (used by staff and by the Google Drive copy)
create or replace function public._album_add(r public.glo_album, p_list jsonb, p_by text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare p_g text := r.g; x jsonb; ids jsonb := '[]'; n bigint;
begin
  if jsonb_typeof(p_list) is distinct from 'array' or jsonb_array_length(p_list) not between 1 and 200 then return jsonb_build_object('ok', false, 'error', 'details'); end if;
  if (select count(*) from public.glo_album_item where g = p_g) + jsonb_array_length(p_list) > 6000 then return jsonb_build_object('ok', false, 'error', 'many'); end if;
  for x in select value from jsonb_array_elements(p_list) loop
    if coalesce(x->>'uid', '') !~ '^[A-Za-z0-9_-]{6,80}$' or coalesce(x->>'kind', '') not in ('photo', 'page') or length(coalesce(x->>'name', '')) not between 1 and 200 or length(coalesce(x->>'section', '')) > 100
      or coalesce(x->>'path', '') !~ ('^' || p_g || '/[A-Za-z0-9._/-]{3,200}$') or coalesce(x->>'thumb', '') !~ ('^' || p_g || '/[A-Za-z0-9._/-]{3,200}$') then return jsonb_build_object('ok', false, 'error', 'details'); end if;
    insert into public.glo_album_item(g, uid, kind, name, section, path, thumb, w, h, bytes, sort, round, by)
      values (p_g, x->>'uid', x->>'kind', x->>'name', nullif(x->>'section', ''), x->>'path', x->>'thumb', (x->>'w')::int, (x->>'h')::int, coalesce((x->>'bytes')::bigint, 0), coalesce((x->>'sort')::int, 0),
        case when x->>'kind' = 'page' then coalesce((r.state->'album'->>'round')::int, 0) + 1 else 0 end, p_by)
      on conflict (g, uid) do update set off = false returning id into n;
    ids := ids || to_jsonb(n);
  end loop;
  return jsonb_build_object('ok', true, 'ids', ids);
end $$;

-- Adds small copies that are already in the file store. uid = the sender's own id of the file, so a repeat send adds nothing.
-- Pages belong to the round that is sent next; the customer sees them only after "preview".
create or replace function public.album_put(p_g text, p_list jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me text := public._album_who(); r public.glo_album;
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if jsonb_typeof(p_list) is distinct from 'array' or jsonb_array_length(p_list) not between 1 and 200 then return jsonb_build_object('ok', false, 'error', 'details'); end if;
  r := public._album_row(p_g); if r.g is null then return jsonb_build_object('ok', false, 'error', 'album'); end if;
  return public._album_add(r, p_list, me);
end $$;

-- ===== Google Drive folder of an album (tools/drive_import.py, signed in with the secret key; nobody else may call these) =====
-- the albums with a folder whose photos may still be added: not closed, choice not sent yet, bill not finished
create or replace function public.album_drive_jobs(p_days int default 120) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('g', a.g, 'no', d.data->>'no', 'link', a.state->'drive'->>'link',
      'sort', (select coalesce(max(i.sort), 0) from public.glo_album_item i where i.g = a.g),
      'have', (select coalesce(jsonb_agg(coalesce(i.section, '') || '|' || i.name), '[]') from public.glo_album_item i where i.g = a.g and i.kind = 'photo')) order by a.state->'drive'->>'ts'), '[]')
  from public.glo_album a join public.docs d on d.path = 'co/gd/orders/' || a.oid and d.data->'album'->>'g' = a.g
  where a.state->'drive'->>'link' is not null and a.state->>'closed' is null and a.state->'photos'->>'sent' is null and d.data->>'status' not in ('cancelled', 'delivered')
    and a.state->'drive'->>'ts' >= to_char(now() - make_interval(days => p_days), 'YYYY-MM-DD') $$;
-- p_list: photos already in the file store. p_info, at the end of a run: {seen, added, failed, err}, shown to staff on the album
create or replace function public.album_drive_put(p_g text, p_list jsonb, p_info jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.glo_album := public._album_row(p_g); x jsonb; n int;
begin
  if r.g is null or r.state->>'closed' is not null then return jsonb_build_object('ok', false, 'error', 'album'); end if;
  if r.state->'photos'->>'sent' is not null then return jsonb_build_object('ok', false, 'error', 'sent'); end if;
  if jsonb_typeof(p_list) = 'array' and jsonb_array_length(p_list) > 0 then
    if exists (select 1 from jsonb_array_elements(p_list) e where e->>'kind' is distinct from 'photo') then return jsonb_build_object('ok', false, 'error', 'details'); end if;
    x := public._album_add(r, p_list, 'drive'); if x->>'ok' <> 'true' then return x; end if;
  end if;
  if p_info is not null and r.state->'drive' is not null then
    update public.glo_album set state = jsonb_set(state, '{drive}', (state->'drive') || jsonb_build_object('at', public._album_ts(), 'seen', (p_info->>'seen')::int, 'failed', coalesce((p_info->>'failed')::int, 0), 'err', left(p_info->>'err', 200))), updated_at = now() where g = p_g;
    if coalesce((p_info->>'added')::int, 0) > 0 then
      select count(*) into n from public.glo_album_item where g = p_g and kind = 'photo' and not off;
      perform public._album_bill_set(r.oid, jsonb_build_object('got', n), null, null, 'drive', 'album: ' || (p_info->>'added') || ' photos copied from Google Drive');
    end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- take away or put back photos or pages (nothing is deleted)
create or replace function public.album_off(p_g text, p_ids bigint[], p_off boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.glo_album; n int;
begin
  if public._album_who() is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  r := public._album_row(p_g); if r.g is null then return jsonb_build_object('ok', false, 'error', 'album'); end if;
  update public.glo_album_item set off = coalesce(p_off, true) where g = p_g and id = any(p_ids); get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'n', n);
end $$;

-- ready = photos can be chosen · reopen = the customer may choose again · preview = send the pages {sheets, price, msg, keep}
-- drive = the Google Drive folder with the photos {link}
-- pages = AI Studio: new pages are in, the counter types the price and sends them (preview)
-- print = goes to print · close / open = the link · note = tick a note {id, done} · wipe = owner: forget the pictures (answers with the files to delete)
create or replace function public.album_act(p_g text, p_act text, p_data jsonb default '{}', p_src text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me text := public._album_who(); r public.glo_album; s jsonb; a jsonb; d jsonb; n int; rnd int; pr numeric; was numeric; ts text := public._album_ts(); files jsonb;
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  r := public._album_row(p_g); if r.g is null then return jsonb_build_object('ok', false, 'error', 'album'); end if;
  s := r.state; a := coalesce(s->'album', '{}'); p_data := coalesce(p_data, '{}');
  if p_act = 'ready' then
    select count(*) into n from public.glo_album_item where g = p_g and kind = 'photo' and not off and path is not null;
    if n = 0 then return jsonb_build_object('ok', false, 'error', 'photos'); end if;
    if s->'photos'->>'sent' is not null then return jsonb_build_object('ok', false, 'error', 'sent'); end if;
    s := s || jsonb_build_object('photos', coalesce(s->'photos', '{}') || jsonb_build_object('ready', ts, 'by', me));
    perform public._album_bill_set(r.oid, jsonb_build_object('st', 'pick', 'photos', n), jsonb_build_object('selTs', ts), 'selection', me, 'album: ' || n || ' photos ready to choose');
  elsif p_act = 'reopen' then
    if s->'photos'->>'ready' is null then return jsonb_build_object('ok', false, 'error', 'photos'); end if;
    s := jsonb_set(s, '{photos}', (s->'photos') - 'sent' - 'count' || jsonb_build_object('ready', ts, 'by', me));
    perform public._album_bill_set(r.oid, jsonb_build_object('st', 'pick'), jsonb_build_object('selTs', ts), 'selection', me, 'album: customer may choose again');
  elsif p_act = 'preview' then
    if coalesce(p_data->>'sheets', '') !~ '^\d{1,3}$' or (p_data->>'sheets')::int not between 1 and 300 or (p_data->>'price' is not null and p_data->>'price' !~ '^\d{1,8}(\.\d{1,2})?$') or length(coalesce(p_data->>'msg', '')) > 500 then
      return jsonb_build_object('ok', false, 'error', 'details'); end if;
    pr := (p_data->>'price')::numeric; rnd := coalesce((a->>'round')::int, 0) + 1;
    if pr = 0 then return jsonb_build_object('ok', false, 'error', 'details'); end if;
    if not exists (select 1 from public.glo_album_item where g = p_g and kind = 'page' and round = rnd and not off) then
      update public.glo_album_item set round = rnd where g = p_g and kind = 'page' and round = rnd - 1 and not off;                 -- the same pages again
    elsif p_data->>'keep' = 'true' then                                                                                              -- only the changed pages are new
      update public.glo_album_item o set round = rnd where o.g = p_g and o.kind = 'page' and o.round = rnd - 1 and not o.off
        and not exists (select 1 from public.glo_album_item w where w.g = p_g and w.kind = 'page' and w.round = rnd and not w.off and w.name = o.name);
    end if;
    select count(*) into n from public.glo_album_item where g = p_g and kind = 'page' and round = rnd and not off and path is not null;
    if n = 0 then return jsonb_build_object('ok', false, 'error', 'pages'); end if;
    select data into d from public.docs where path = 'co/gd/orders/' || r.oid;
    select (e->>'price')::numeric into was from jsonb_array_elements(d->'lines') e where e->>'album' = 'true' limit 1;
    s := s || jsonb_build_object('album', jsonb_build_object('round', rnd, 'sheets', (p_data->>'sheets')::int, 'price', coalesce(pr, was), 'was', was, 'msg', coalesce(p_data->>'msg', ''), 'out', ts, 'by', me));
    perform public._album_bill_set(r.oid, jsonb_build_object('st', 'check', 'pgs', 0, 'round', rnd, 'asked', (p_data->>'sheets')::int), null, 'approval', me,
      'album: pages sent, round ' || rnd || ', planned ' || coalesce(d->'album'->>'planned', '?') || ' sheets, now ' || (p_data->>'sheets') || case when pr is not null and pr <> was then ' · price ' || was || ' → ' || pr else '' end);
  elsif p_act = 'pages' then
    select count(*) into n from public.glo_album_item where g = p_g and kind = 'page' and round = coalesce((a->>'round')::int, 0) + 1 and not off and path is not null;
    if n = 0 then return jsonb_build_object('ok', false, 'error', 'pages'); end if;
    perform public._album_bill_set(r.oid, jsonb_build_object('pgs', n), null, null, me, 'album: ' || n || ' pages ready to send to the customer');
  elsif p_act = 'drive' then                                                    -- {link}: photos are copied from this folder; empty = no folder
    if coalesce(p_data->>'link', '') = '' then s := s - 'drive';
    elsif length(p_data->>'link') > 400 or p_data->>'link' !~ '^https://drive\.google\.com/(drive/(u/\d+/)?folders/|open\?id=)[A-Za-z0-9_-]{10,}' then return jsonb_build_object('ok', false, 'error', 'folder');
    else s := s || jsonb_build_object('drive', jsonb_build_object('link', p_data->>'link', 'by', me, 'ts', ts)); end if;
  elsif p_act = 'print' then                                                    -- allowed without the customer's yes, but the history says so
    perform public._album_bill_set(r.oid, jsonb_build_object('st', 'print'), null, 'progress', me, 'album: to print' || case when a->>'ok' is null then ' WITHOUT the customer''s yes' else '' end);
    s := s || jsonb_build_object('print', ts);
  elsif p_act = 'close' then s := s || jsonb_build_object('closed', ts);
  elsif p_act = 'open' then s := s - 'closed';
  elsif p_act = 'note' then
    update public.glo_album_note set done = coalesce((p_data->>'done')::boolean, true) where g = p_g and id = (p_data->>'id')::bigint;
  elsif p_act = 'wipe' then
    if me <> 'owner' then return jsonb_build_object('ok', false, 'error', 'no'); end if;
    select coalesce(jsonb_agg(f), '[]') into files from (select path f from public.glo_album_item where g = p_g and path is not null union select thumb from public.glo_album_item where g = p_g and thumb is not null) y;
    update public.glo_album_item set path = null, thumb = null, bytes = 0 where g = p_g;    -- names and hearts stay
    s := s || jsonb_build_object('closed', ts, 'wiped', ts);
    perform public._album_bill_set(r.oid, '{}', null, null, me, 'album: gallery pictures removed');
  else return jsonb_build_object('ok', false, 'error', 'what'); end if;
  update public.glo_album set state = s, updated_at = now() where g = p_g;
  return jsonb_build_object('ok', true) || case when files is null then '{}' else jsonb_build_object('files', files) end;
end $$;

-- AI Studio: "I am working on this album" (or not any more), and where its folder is on a Mac. p_job = gd:<bill id>
create or replace function public.album_work(p_job text, p_on boolean, p_src text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); d jsonb;
begin
  if s.session_id is null or s.co <> 'gd' then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  select data into d from public.docs where path = 'co/gd/orders/' || substr(p_job, 4) and p_job like 'gd:%' and data ? 'album' and data->>'status' <> 'cancelled';
  if d is null then return jsonb_build_object('ok', false, 'error', 'album'); end if;
  if not coalesce(p_on, true) then delete from public.work_live where co = s.co and sid = s.sid and job = p_job; return jsonb_build_object('ok', true); end if;
  insert into public.work_live as w (co, sid, job, part, since, src) values (s.co, s.sid, p_job, 'album', now(), left(p_src, 40))
    on conflict (co, sid) do update set job = excluded.job, part = excluded.part, since = excluded.since, src = excluded.src;
  if d->>'status' = 'new' then perform public._album_bill_set(substr(p_job, 4), '{}', null, 'progress', s.sid, 'album: started in AI Studio'); end if;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.album_folder(p_job text, p_device text, p_path text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me text := public._album_who();
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if not (p_job like 'gd:%' and exists (select 1 from public.docs where path = 'co/gd/orders/' || substr(p_job, 4) and data ? 'album')) then return jsonb_build_object('ok', false, 'error', 'album'); end if;
  if coalesce(p_path, '') !~ '^(/|[A-Za-z]:\\|\\\\)' or length(p_path) > 1000 or length(coalesce(p_device, '')) not between 1 and 80 then return jsonb_build_object('ok', false, 'error', 'folder'); end if;
  insert into public.job_folders(job, device, path, by) values (p_job, p_device, p_path, me) on conflict (job, device) do update set path = excluded.path, by = excluded.by, at = now();
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public._album_ts(), public._album_who(), public._album_row(text), public._album_bill(jsonb, numeric), public._album_bill_set(text, jsonb, jsonb, text, text, text), public._album_add(public.glo_album, jsonb, text), public.album_drive_jobs(int), public.album_drive_put(text, jsonb, jsonb),
  public.album_open(text), public.album_pick(text, bigint, boolean), public.album_note(text, bigint, numeric, numeric, text), public.album_note_del(text, bigint), public.album_send(text, text, int),
  public.album_list(int), public.album_get(text, text), public.album_put(text, jsonb), public.album_off(text, bigint[], boolean), public.album_act(text, text, jsonb, text), public.album_work(text, boolean, text), public.album_folder(text, text, text)
  from public, anon, authenticated;
grant execute on function public.album_open(text), public.album_pick(text, bigint, boolean), public.album_note(text, bigint, numeric, numeric, text), public.album_note_del(text, bigint), public.album_send(text, text, int) to anon, authenticated;
grant execute on function public.album_list(int), public.album_get(text, text), public.album_put(text, jsonb), public.album_off(text, bigint[], boolean), public.album_act(text, text, jsonb, text), public.album_work(text, boolean, text), public.album_folder(text, text, text) to authenticated;
grant execute on function public.album_drive_jobs(int), public.album_drive_put(text, jsonb, jsonb) to service_role;

-- The small copies. Public by exact address only: every address holds the album's secret code, and nobody can list the files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('glo-album', 'glo-album', true, 8000000, array['image/jpeg'])
  on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "glo album files" on storage.objects;
create policy "glo album files" on storage.objects for all to authenticated using (bucket_id = 'glo-album' and public.my_staff() is null) with check (bucket_id = 'glo-album' and public.my_staff() is null);

-- Undo: drop function every album_… and _album_… above; drop table glo_album_note, glo_album_pick, glo_album_item, glo_album; drop index docs_album_g; drop policy "glo album files" on storage.objects.
