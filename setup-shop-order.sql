-- Ready-made frames and albums (shop-pics.js) ordered on the website at their price. LIVE since 1 Jan 2027, 7:20 PM, on the owner's card answer "Yes, add to basket".
-- Only glo_public_order changes, in one place: a new kind of item, type 'shop' {item: id in the price list, qty}. Everything else is as in setup-border-days.sql.
-- Run BEFORE SHOPBUY is set to true in the website. Undo: run setup-border-days.sql again (and SHOPBUY false).
CREATE OR REPLACE FUNCTION public.glo_public_order(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  it jsonb; st jsonb; x jsonb; f jsonb; ln jsonb; ci jsonb;
  phone text := regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g');
  cname text := left(trim(coalesce(p->>'name', '')), 80);
  email text := left(trim(coalesce(p->>'email', '')), 120);
  tok text := coalesce(p->>'token', '');
  nowc timestamp := now() at time zone 'Asia/Colombo'; today date := (now() at time zone 'Asia/Colombo')::date;
  now_t text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  lines jsonb := '[]'; items jsonb := '[]'; det text[] := '{}'; borders text[] := '{}';
  lead int := 0; nframes int := 0; fsum numeric := 0; sub numeric := 0; pct int := 0; damt numeric := 0;
  q int; pq int; nm text; sz text; price numeric; quotes int := 0; firstk text; orient text;
  day date; due timestamptz; seq int; id text; no text; asg text; recent int; files jsonb; nfiles int := 0;
begin
  if length(p::text) > 200000 then return jsonb_build_object('error', 'Too much information in one order.'); end if;
  if cname = '' then return jsonb_build_object('error', 'Please type your name.'); end if;
  if length(regexp_replace(phone, '\D', '', 'g')) < 9 then return jsonb_build_object('error', 'Please type your phone number.'); end if;
  if tok !~ '^[a-z0-9]{24}$' then return jsonb_build_object('error', 'Please reload the page and try again.'); end if;
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') = 0 or jsonb_array_length(p->'items') > 30 then
    return jsonb_build_object('error', 'Your basket is empty.'); end if;
  select count(*) into recent from docs where coll = 'co/gd/orders' and data->>'series' = 'OG-'
     and right(regexp_replace(data->>'phone', '\D', '', 'g'), 9) = right(regexp_replace(phone, '\D', '', 'g'), 9)
     and updated_at > now() - interval '1 day';
  if recent >= 8 then return jsonb_build_object('error', 'Many orders from this number today. Please message us on WhatsApp.'); end if;

  select data->'list' into it from docs where path = 'co/gd/cfg/items';
  select data into st from docs where path = 'co/gd/cfg/settings';

  for x in select * from jsonb_array_elements(p->'items') loop
    select coalesce(jsonb_agg(jsonb_build_object('path', e->>'path', 'name', left(coalesce(e->>'name', ''), 120),
             'qty', greatest(1, least(500, coalesce((e->>'qty')::int, 1))), 'w', (e->>'w')::int, 'h', (e->>'h')::int)), '[]')
      into files from jsonb_array_elements(coalesce(x->'files', '[]')) e
     where e->>'path' like 't/' || tok || '/%' and e->>'path' ~ '^t/[a-z0-9]{24}/[A-Za-z0-9._-]{1,120}$';
    nfiles := nfiles + jsonb_array_length(files);
    ci := null; price := 0; q := 1;

    if x->>'type' = 'frame' then
      nframes := nframes + 1;
      sz := x->>'size';
      if coalesce((x->>'custom')::boolean, false) then
        sz := greatest(3, least(72, coalesce((x->>'cw')::int, 0))) || '×' || greatest(3, least(72, coalesce((x->>'ch')::int, 0)));
        nm := (case when x->>'kind' = 'Duro' then 'Duro' else 'Glass' end) || ' frame ' || sz || ' custom (price on WhatsApp)';
        quotes := quotes + 1;
      else
        nm := (case when x->>'kind' = 'Duro' then 'Duro' else 'Glass' end) || ' frame ' || coalesce(sz, '');
        select e into ci from jsonb_array_elements(it) e where e->>'name' = nm;
        if ci is null then return jsonb_build_object('error', 'Size ' || coalesce(sz, '?') || ' is not available. Please choose another.'); end if;
        price := (ci->>'price')::numeric; fsum := fsum + price;
      end if;
      lead := greatest(lead, case when x->>'kind' = 'Duro' then 1 when x->>'days' ~ '^[0-9]{1,2}$' and not coalesce((x->>'custom')::boolean, false) then greatest(1, least(14, (x->>'days')::int)) else 2 end);
      firstk := coalesce(firstk, case when x->>'kind' = 'Duro' then 'Duro' else 'Glass' end);
      orient := coalesce(orient, case when coalesce((x->>'land')::boolean, false) then 'Landscape' else 'Portrait' end);
      if x->>'kind' <> 'Duro' and coalesce(x->>'border', '') ~ '^[A-Za-z0-9-]{1,12}$' then borders := borders || (x->>'border'); end if;
      det := det || ('🖼 ' || nm || case when x->>'kind' <> 'Duro' then ' · border ' || coalesce(x->>'border', '?') else '' end
        || ' · ' || left(coalesce(x->>'mat', 'Thin'), 10) || ' white border'
        || case when coalesce((x->>'land')::boolean, false) then ' · landscape' else ' · portrait' end
        || case when x->>'kind' <> 'Duro' and x->>'days' = '1' then ' · the page said 1 DAY: check that the frame is there, then confirm the day' else '' end
        || case when x->>'fill' = 'Frame only' then ' · FRAME ONLY, customer brings the item' else '' end
        || case when coalesce(x->>'edits', '') <> '' then ' · edits: ' || left(x->>'edits', 200) else '' end
        || case when coalesce(x->>'note', '') <> '' then ' · note: ' || left(x->>'note', 400) else '' end);

    elsif x->>'type' = 'print' then
      select coalesce(sum((e->>'qty')::int), 0) into pq from jsonb_array_elements(files) e;
      if pq = 0 then return jsonb_build_object('error', 'Please add the photos to print.'); end if;
      q := pq;
      if coalesce((x->>'custom')::boolean, false) then
        nm := 'Print custom size (price on WhatsApp)'; quotes := quotes + 1;
      else
        sz := x->>'size';
        nm := case when sz = '4×6' and pq >= 51 then 'Print 4×6 (51+ copies)' when sz = '4×6' then 'Print 4×6 (1–50 copies)' else 'Print ' || coalesce(sz, '') end;
        select e into ci from jsonb_array_elements(it) e where e->>'name' = nm;
        if ci is null then return jsonb_build_object('error', 'Print size ' || coalesce(sz, '?') || ' is not available.'); end if;
        price := (ci->>'price')::numeric;
      end if;
      det := det || ('🖨 ' || pq || ' × ' || nm || ' · ' || left(coalesce(x->>'finish', 'Glossy'), 10)
        || ' · white border ' || greatest(0, least(12, coalesce((x->>'pbw')::int, 0))) || ' mm ' || left(coalesce(x->>'pbc', ''), 10)
        || ' · ' || left(coalesce(x->>'fit', 'Fill'), 20));

    elsif x->>'type' = 'design' then
      lead := greatest(lead, 2); quotes := quotes + 1;
      nm := case x->>'service' when 'Photo restoration' then 'Photo restoration (quote)'
              when 'Memorial photo' then 'Memorial photo design (quote)' when 'Photo album' then 'Album'
              else 'Graphic design (quote)' end;
      select e into ci from jsonb_array_elements(it) e where e->>'name' = nm;
      nm := left(coalesce(x->>'service', 'Design'), 40) || case when x->>'service' = 'Photo album'
              then ' ' || left(coalesce(x->>'albSize', ''), 10) || ' · ' || left(coalesce(x->>'albPg', ''), 4) || ' pages'
              else ' · ' || left(coalesce(x->>'style', ''), 12) || ' · ' || left(coalesce(x->>'dsize', ''), 10) || ' · ' || left(coalesce(x->>'out', ''), 20) end
            || ' (quote)';
      det := det || ('🎨 ' || nm
        || case when coalesce(x->>'t1', '') || coalesce(x->>'t2', '') <> '' then ' · words: ' || left(concat_ws(' / ', nullif(x->>'t1', ''), nullif(x->>'t2', '')), 200) else '' end
        || case when coalesce(x->>'layout', '') <> '' then ' · ' || left(x->>'layout', 20) else '' end
        || case when coalesce(x->>'drive', '') ~ '^https://' then ' · Drive: ' || left(x->>'drive', 300) else '' end
        || case when coalesce(x->>'note', '') <> '' then ' · note: ' || left(x->>'note', 400) else '' end);

    elsif x->>'type' = 'shop' then
      /* a ready-made frame or album: name and price always from the price list, never from the page */
      q := greatest(1, least(20, coalesce((x->>'qty')::int, 1)));
      select e into ci from jsonb_array_elements(it) e
       where e->>'id' = x->>'item' and not coalesce((e->>'hidden')::boolean, false) and not coalesce((e->>'variable')::boolean, false)
         and coalesce((e->>'active')::boolean, true) and e->>'price' ~ '^[0-9]+(\.[0-9]+)?$' and (e->>'price')::numeric > 0;
      if ci is null then return jsonb_build_object('error', left(coalesce(x->>'name', 'This item'), 60) || ' is not available now. Please remove it from the basket.'); end if;
      lead := greatest(lead, 1); price := (ci->>'price')::numeric; nm := ci->>'name';
      det := det || ('🛍 ' || q || ' × ' || nm || ' · ready-made: check that it is in the shop');

    elsif x->>'type' = 'gift' then
      lead := greatest(lead, 2);
      q := greatest(1, least(100, coalesce((x->>'qty')::int, 1)));
      if x->>'gift' = 'Double-side frame' then
        select e into ci from jsonb_array_elements(it) e where e->>'name' ilike '%double side frame%';
        price := coalesce((ci->>'price')::numeric, 0);
        nm := coalesce(ci->>'name', 'Double side frame');
      else
        nm := case x->>'gift' when 'Photo mug' then 'Mug printing' when 'Photo album' then 'Album' else null end;
        if nm is not null then select e into ci from jsonb_array_elements(it) e where e->>'name' = nm; end if;
        nm := left(coalesce(x->>'gift', 'Gift'), 30)
          || case when x->>'gift' in ('T-shirt', 'Photo mug') then ' · ' || left(coalesce(x->>'pcol', ''), 10) else '' end
          || case when x->>'gift' = 'T-shirt' then ' · size ' || left(coalesce(x->>'tsize', ''), 4) else '' end
          || ' (quote)';
        quotes := quotes + 1;
      end if;
      det := det || ('🎁 ' || q || ' × ' || nm
        || case when coalesce(x->>'text', '') <> '' then ' · text "' || left(x->>'text', 120) || '" ' || left(coalesce(x->>'tcol', ''), 10) || ', ' || left(coalesce(x->>'tplace', ''), 10) else '' end);
    else
      continue;
    end if;

    ln := jsonb_build_object('iid', ci->>'id', 'qty', q, 'use', coalesce(ci->'recipe', '[]'), 'cost', null, 'free', false,
            'kind', coalesce(ci->>'kind', case x->>'type' when 'frame' then 'frame' when 'print' then 'print' when 'design' then 'design' else 'service' end),
            'name', nm, 'price', price, 'listPrice', price);
    lines := lines || jsonb_build_array(ln);
    sub := sub + price * q;
    items := items || jsonb_build_array(jsonb_build_object('type', x->>'type', 'line', nm, 'files', files));
  end loop;

  if jsonb_array_length(lines) = 0 then return jsonb_build_object('error', 'Your basket is empty.'); end if;
  pct := case when nframes >= 5 then 10 when nframes >= 3 then 5 else 0 end;
  damt := round(fsum * pct / 100.0);

  begin day := (p->>'day')::date; exception when others then day := null; end;
  if day is null or day < today + lead then day := today + lead; end if;
  if day > today + lead + 21 then day := today + lead + 21; end if;
  if day = today then due := now() + interval '60 minutes';
  else due := ((day::timestamp + make_interval(mins => (public.glo_hours(day))[1] + 120)) at time zone 'Asia/Colombo'); end if;

  perform pg_advisory_xact_lock(hashtext('glo-og-seq'));
  seq := public.glo_next_og();
  no := 'OG-' || lpad(seq::text, 4, '0');
  id := 'w' || to_char(now(), 'YYMMDDHH24MISS') || substr(md5(random()::text), 1, 5);
  asg := coalesce(st->'counterOrder'->>0, '');

  insert into docs(path, coll, data, ts, updated_at) values ('co/gd/orders/' || id, 'co/gd/orders', jsonb_build_object(
    'by', 'web', 'no', no, 'ts', now_t, 'series', 'OG-', 'seq', seq,
    'due', to_char(due at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'due0', to_char(due at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'log', jsonb_build_array(jsonb_build_object('s', 'new', 'by', 'customer', 'ts', now_t, 'note', 'Online order · waiting for bank transfer')),
    'pts', null, 'vch', null, 'late', null, 'lang', 'en', 'delays', '[]'::jsonb, 'walkin', false, 'noWa', false,
    'name', cname, 'phone', phone, 'email', email,
    'lines', lines, 'sub', sub,
    'disc', case when damt > 0 then jsonb_build_object('by', 'web', 'amt', damt, 'pct', pct, 'appr', null) else null end,
    'total', sub - damt, 'pays', '[]'::jsonb, 'status', 'new', 'assignee', asg,
    'frame', case when firstk is null then null else jsonb_build_object('type', firstk, 'model', array_to_string(borders, ', '),
               'supplier', '', 'glass', '', 'orient', orient, 'stand', '', 'clip', '', 'src', '') end,
    'details', left('🌐 ONLINE ORDER · PAYMENT PENDING: start only after the bank transfer is confirmed. '
      || case when p->>'get' = 'Deliver to me' then '🚚 Deliver by ' || left(coalesce(p->>'ride', 'Uber'), 10) || ' to: ' || left(coalesce(p->>'address', ''), 200) || ' (confirm the charge first). '
              else '🏬 Collect at GLO. ' end
      || '📅 ' || to_char(day, 'Dy DD Mon') || '. '
      || case when coalesce((p->>'proof')::boolean, true) then '✅ Send a proof on WhatsApp before printing. ' else '' end
      || case when nfiles > 0 then '📷 ' || nfiles || ' photo' || case when nfiles > 1 then 's' else '' end || ': www.glodigitalstudio.com/files/#' || tok || ' . ' else '' end
      || array_to_string(det, ' | '), 2000),
    'web', jsonb_build_object('src', 'online', 'kind', 'order', 'pay', 'pending', 'token', tok, 'get', left(coalesce(p->>'get', ''), 20),
      'ride', left(coalesce(p->>'ride', ''), 10), 'address', left(coalesce(p->>'address', ''), 300), 'day', day,
      'proof', coalesce((p->>'proof')::boolean, true), 'items', items, 'quotes', quotes,
      'wipe', case when p->>'wipe' = 'now' then 'now' else 'week' end)
  ), now_t, now());

  return jsonb_build_object('ok', true, 'no', no, 'sub', sub, 'disc', damt, 'pct', pct, 'total', sub - damt, 'quotes', quotes,
    'day', day, 'files', nfiles);
end $function$
;
