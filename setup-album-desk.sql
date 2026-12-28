-- Album making for customers abroad (owner, voice, 28 Dec 2026): photographers and families, own account, new order with photos, videos or a link, finished work back in the same place.
-- Run once in the Supabase SQL editor, after setup-office-google.sql. Safe to run again. Then deploy supabase/functions/album-desk (Verify JWT off).
-- Everybody who opens an account is a normal customer: our normal gallery, one price list that everybody sees (settings.albumPrices [{name, price}], typed by the owner).
-- Only the owner registers a photographer (kind 'pro', album_staff 'add'): gallery without our name or with their own. The visitor's page never says that this exists, and a discount is only what the owner writes on the order.
-- gallery_open() gets one new key, brand (see the end).
-- Nothing works for a visitor until the owner ticks "Album making" in Candid Cine Frame settings (settings.albumDesk).
-- The tables are shut for everybody. The visitor's page talks only to the function album-desk, which alone may call album_do(). The owner uses album_staff().
-- An order is a normal job (kind "out", src "album") in co/ccf/jobs, so it is on the Jobs page with its own number. Only its link to the account is kept here.
-- Undo: drop function album_do, album_staff, album_brand, _album_view, _album_me; drop table album_orders, album_sessions, album_hits, album_accounts.

create table if not exists public.album_accounts (
  id text primary key, phone text not null unique, name text not null, email text not null default '', country text not null default '',
  kind text not null default 'home' check (kind in ('pro','home')),
  brand jsonb not null default '{}', pin_hash text not null, tries int not null default 0, locked timestamptz, off boolean not null default false,
  made timestamptz not null default now(), seen timestamptz not null default now());
create table if not exists public.album_sessions (tok text primary key, acc text not null references public.album_accounts(id) on delete cascade, till timestamptz not null);
create table if not exists public.album_orders (
  job text primary key, acc text not null references public.album_accounts(id) on delete cascade, folder text, link text, n int not null default 0, bytes bigint not null default 0, at timestamptz not null default now());
create index if not exists album_orders_acc on public.album_orders(acc);
create index if not exists album_sessions_acc on public.album_sessions(acc);
-- sign-ups and wrong PINs, counted per visitor (a fingerprint of the internet address, never the address)
create table if not exists public.album_hits (at timestamptz not null default now(), k text not null, ip text not null);
create index if not exists album_hits_at on public.album_hits(at);
do $$ declare t text; begin
  foreach t in array array['album_accounts','album_sessions','album_orders','album_hits'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop;
end $$;

create or replace function public._album_me(a public.album_accounts) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object('name', a.name, 'phone', a.phone, 'email', a.email, 'country', a.country, 'kind', a.kind, 'brand', a.brand) $$;

-- what the customer may see of a job. Never: staff names, notes, money, other links
create or replace function public._album_view(p_job text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', o.job, 'no', j->>'no', 'title', j->>'title', 'ts', j->>'ts', 'want', coalesce(j->'ord'->'want', '[]'), 'show', j->'ord'->>'show', 'price', coalesce(j->'ord'->>'price', ''),
    'n', o.n, 'bytes', o.bytes, 'links', coalesce(j->'ord'->'links', '[]'), 'got', coalesce(j->'ord'->>'files', ''), 'src', coalesce(j->>'src', ''),
    'st', case when j->>'status' = 'cancelled' then 'off' when j->>'status' = 'done' or ((coalesce(j->>'album', '') = 'true' or coalesce(j->>'video', '') = 'true') and (coalesce(j->>'album', '') <> 'true' or s ? 'albumDone') and (coalesce(j->>'video', '') <> 'true' or s ? 'vdelivered')) then 'done'
               when coalesce(j->'ord'->>'ok', '') <> '' then 'ok'
               when jsonb_array_length(coalesce(j->'ord'->'back', '[]')) > 0 or s ? 'preview' or s ? 'vpreview' or s ? 'pdeliver' or j->'ups'->'finished'->>'st' = 'ok' then 'look'
               when coalesce(t->>'album', '') || coalesce(t->>'photo', '') || coalesce(t->>'video', '') <> '' then 'work' else 'new' end,
    'back', (select coalesce(jsonb_agg(x order by x->>'ts'), '[]') from (
        select jsonb_build_object('t', b->>'t', 'link', b->>'link', 'ts', b->>'ts') x from jsonb_array_elements(coalesce(j->'ord'->'back', '[]')) b
        union all select jsonb_build_object('t', w.t, 'link', s->w.k->>'link', 'ts', s->w.k->>'ts') from (values ('notified','Photos to choose from'), ('preview','Album design'), ('pdeliver','Finished photos'), ('vpreview','Video preview'), ('vdelivered','Finished video')) w(k, t) where s->w.k->>'link' ~ '^https://'
        union all select jsonb_build_object('t', 'Finished files', 'link', j->'ups'->'finished'->>'link', 'ts', j->'ups'->'finished'->>'okTs') where j->'ups'->'finished'->>'st' = 'ok' and not coalesce(s->'pdeliver'->>'link', '') ~ '^https://') y),
    'msgs', coalesce((select jsonb_agg(jsonb_build_object('ts', m->>'ts', 'me', m->>'w' = 'c', 'text', m->>'text')) from jsonb_array_elements(coalesce(j->'ord'->'msgs', '[]')) m), '[]'))
  from public.album_orders o join public.docs d on d.path = 'co/ccf/jobs/' || o.job, lateral (select d.data j, coalesce(d.data->'steps', '{}') s, coalesce(d.data->'team', '{}') t) q
  where o.job = p_job $$;

-- the photographer's own name and logo for the gallery without our name. null = no name at all. For other functions of the database only
create or replace function public.album_brand(p_job text) returns jsonb language sql stable security definer set search_path = public as $$
  select a.brand from public.album_orders o join public.album_accounts a on a.id = o.acc join public.docs d on d.path = 'co/ccf/jobs/' || o.job
  where o.job = p_job and not a.off and a.kind = 'pro' and coalesce(d.data->'ord'->>'show', 'mine') = 'mine' and coalesce(a.brand->>'name', '') <> '' $$;

create or replace function public.album_do(p_act text, p jsonb, p_ip text default '') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  a public.album_accounts; o public.album_orders; tok text; now_t text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  ph text := regexp_replace(coalesce(p->>'phone', ''), '[^0-9]', '', 'g'); pin text := coalesce(p->>'pin', ''); s jsonb; b jsonb; jid text; jno int; want jsonb; links jsonb; txt text; title text; v boolean; al boolean;
begin
  if coalesce((select (data->>'albumDesk')::boolean from public.docs where path = 'co/ccf/cfg/settings'), false) is not true then return '{"error":"closed"}'; end if;
  if length(p::text) > 260000 then return '{"error":"bad"}'; end if;

  if p_act = 'prices' then return jsonb_build_object('prices', coalesce((select data->'albumPrices' from public.docs where path = 'co/ccf/cfg/settings'), '[]')); end if;

  if p_act in ('join', 'in') then
    ph := regexp_replace(ph, '^00', '');
    if length(ph) not between 8 and 15 or left(ph, 1) = '0' then return '{"error":"phone"}'; end if;
    delete from public.album_hits where at < now() - interval '1 day'; delete from public.album_sessions where till < now();
    if p_act = 'join' then
      if length(trim(coalesce(p->>'name', ''))) < 2 then return '{"error":"name"}'; end if;
      if pin !~ '^\d{6}$' or pin ~ '^(\d)\1+$' or pin in ('123456', '654321', '012345') then return '{"error":"pin"}'; end if;
      if exists (select 1 from public.album_accounts where phone = ph) then return '{"error":"have"}'; end if;
      if (select count(*) from public.album_hits where k = 'join' and ip = p_ip) >= 5 or (select count(*) from public.album_hits where k = 'join') >= 60 then return '{"error":"many"}'; end if;
      insert into public.album_hits(k, ip) values ('join', p_ip);
      insert into public.album_accounts(id, phone, name, email, country, kind, pin_hash) values ('A' || encode(gen_random_bytes(6), 'hex'), ph, left(trim(p->>'name'), 80), left(trim(coalesce(p->>'email', '')), 120), left(trim(coalesce(p->>'country', '')), 60), 'home', crypt(pin, gen_salt('bf'))) on conflict (phone) do nothing returning * into a;
      if a.id is null then return '{"error":"have"}'; end if;
    else
      if (select count(*) from public.album_hits where k = 'pin' and ip = p_ip) >= 30 then return '{"error":"wait"}'; end if;
      select * into a from public.album_accounts where phone = ph for update;
      if a.id is not null and a.locked > now() then return '{"error":"wait"}'; end if;
      if a.id is null or a.pin_hash <> crypt(pin, a.pin_hash) then
        insert into public.album_hits(k, ip) values ('pin', p_ip);
        update public.album_accounts set tries = case when tries >= 4 then 0 else tries + 1 end, locked = case when tries >= 4 then now() + interval '15 minutes' end where id = a.id;
        return '{"error":"wrong"}';   -- the same words for an unknown number
      end if;
      if a.off then return '{"error":"off"}'; end if;
      update public.album_accounts set tries = 0, locked = null, seen = now() where id = a.id;
    end if;
    tok := encode(gen_random_bytes(24), 'hex');
    insert into public.album_sessions values (encode(digest(tok, 'sha256'), 'hex'), a.id, now() + interval '90 days');
    return jsonb_build_object('t', tok, 'me', public._album_me(a));
  end if;

  select x.* into a from public.album_sessions z join public.album_accounts x on x.id = z.acc where z.tok = encode(digest(coalesce(p->>'t', ''), 'sha256'), 'hex') and z.till > now() and not x.off;
  if a.id is null then return '{"error":"signin"}'; end if;

  if p_act = 'out' then delete from public.album_sessions where public.album_sessions.tok = encode(digest(p->>'t', 'sha256'), 'hex'); return '{"ok":true}';
  elsif p_act = 'list' then
    update public.album_accounts set seen = now() where id = a.id;
    return jsonb_build_object('me', public._album_me(a), 'orders', coalesce((select jsonb_agg(w order by w->>'ts' desc) from public.album_orders z, lateral public._album_view(z.job) w where z.acc = a.id and w is not null), '[]'));
  elsif p_act = 'me' then
    b := coalesce(p->'brand', '{}');
    if coalesce(b->>'logo', '') <> '' and (b->>'logo' !~ '^data:image/(png|jpeg);base64,[A-Za-z0-9+/]+=*$' or length(b->>'logo') > 205000) then return '{"error":"logo"}'; end if;
    if coalesce(b->>'web', '') <> '' and b->>'web' !~ '^https?://[^\s"<>]+$' then return '{"error":"web"}'; end if;
    update public.album_accounts set name = coalesce(nullif(left(trim(p->>'name'), 80), ''), name), email = left(trim(coalesce(p->>'email', email)), 120), country = left(trim(coalesce(p->>'country', country)), 60),
      brand = jsonb_build_object('name', left(trim(coalesce(b->>'name', '')), 80), 'logo', coalesce(b->>'logo', ''), 'phone', left(trim(coalesce(b->>'phone', '')), 30), 'email', left(trim(coalesce(b->>'email', '')), 120), 'web', left(coalesce(b->>'web', ''), 200), 'insta', left(regexp_replace(coalesce(b->>'insta', ''), '[^A-Za-z0-9._]', '', 'g'), 40))
      where id = a.id returning * into a;
    return jsonb_build_object('me', public._album_me(a));
  elsif p_act = 'order' then
    title := left(trim(coalesce(p->>'title', '')), 90); if title = '' then return '{"error":"title"}'; end if;
    if (select count(*) from public.album_orders z where z.acc = a.id and z.at > now() - interval '1 day') >= 10 then return '{"error":"many"}'; end if;
    if jsonb_typeof(p->'want') <> 'array' or jsonb_typeof(coalesce(p->'links', '[]')) <> 'array' then return '{"error":"bad"}'; end if;
    select coalesce(jsonb_agg(x), '[]') into want from jsonb_array_elements_text(p->'want') x where x in ('album', 'photo', 'video');
    if jsonb_array_length(want) = 0 then return '{"error":"want"}'; end if;
    select coalesce(jsonb_agg(left(x, 600)), '[]') into links from (select x from jsonb_array_elements_text(coalesce(p->'links', '[]')) x where x ~* '^https?://[^\s"<>]+$' limit 10) z;
    v := want ? 'video'; al := want ? 'album';
    /* one order at a time, so two never get the same number */
    perform pg_advisory_xact_lock(7390001);
    select data into s from public.docs where path = 'co/ccf/cfg/settings';
    select greatest(coalesce(nullif(regexp_replace(coalesce(s->>'jobFloor', ''), '\D', '', 'g'), '')::int, 0), coalesce((select max((data->>'no')::int) from public.docs where coll = 'co/ccf/jobs' and data->>'no' ~ '^\d{1,8}$'), 0)) + 1 into jno;
    jid := 'P' || to_char(now(), 'YYMMDD') || encode(gen_random_bytes(5), 'hex');
    txt := 'Order from the album making page';
    insert into public.docs(path, coll, data, ts, updated_at) values ('co/ccf/jobs/' || jid, 'co/ccf/jobs', jsonb_build_object(
      'no', jno, 'title', title, 'client', a.name, 'phone', '+' || a.phone, 'email', a.email, 'kind', 'out', 'clientOf', 'ccf', 'src', 'album', 'noName', a.kind = 'pro',
      'photo', true, 'video', v, 'album', al, 'albumSheets', null, 'events', '[]'::jsonb, 'contacts', '[]'::jsonb, 'files', '[]'::jsonb, 'wagroup', '',
      'team', '{"photo":"","album":"","video":""}'::jsonb, 'notes', txt, 'steps', '{}'::jsonb, 'status', 'active', 'ts', now_t, 'by', 'customer',
      'ord', jsonb_build_object('want', want, 'size', left(coalesce(p->>'size', ''), 60), 'pages', left(coalesce(p->>'pages', ''), 40), 'by', case when p->>'by' ~ '^\d{4}-\d{2}-\d{2}$' then p->>'by' else '' end,
        'note', left(coalesce(p->>'note', ''), 3000), 'links', links, 'show', case when a.kind = 'home' then 'ccf' when p->>'show' = 'none' then 'none' else 'mine' end, 'kind', a.kind, 'country', a.country, 'files', case when p->>'files' = 'true' then 'wait' else '' end)), now_t, now());
    insert into public.album_orders(job, acc) values (jid, a.id);
    /* the owner's phone rings: only that there is an order, never who or what. A fault here never stops the order */
    begin
      if exists (select 1 from public.link_push) then insert into public.link_alert(id, co, k, ch, imp) values (md5('album' || jid), 'ccf', 'album', '', true) on conflict (id) do nothing; perform public._sl_wake(); end if;
    exception when others then raise warning 'album alert: %', sqlerrm; end;
    return public._album_view(jid);
  end if;

  select z.* into o from public.album_orders z where z.job = album_do.p->>'job' and z.acc = a.id for update;
  if o.job is null or not exists (select 1 from public.docs where path = 'co/ccf/jobs/' || o.job) then return '{"error":"gone"}'; end if;

  if p_act = 'see' then return public._album_view(o.job);
  elsif p_act = 'where' then   -- for album-desk: the folder's name and place. Finished and cancelled orders take no more files
    select data into s from public.docs where path = 'co/ccf/jobs/' || o.job;
    if s->>'status' <> 'active' then return '{"error":"shut"}'; end if;
    return jsonb_build_object('name', (s->>'no') || ' ' || (s->>'client'), 'at', coalesce(s->'ups'->>'at', ''), 'folder', o.folder, 'n', o.n, 'bytes', o.bytes);
  elsif p_act = 'folder' then
    update public.album_orders set folder = p->>'folder', link = p->>'link' where public.album_orders.job = o.job;
    update public.docs set data = data || jsonb_build_object('ups', coalesce(data->'ups', '{}') || jsonb_build_object('at', p->>'at'), 'ord', coalesce(data->'ord', '{}') || jsonb_build_object('folder', p->>'link', 'files', 'wait')), updated_at = clock_timestamp() where path = 'co/ccf/jobs/' || o.job;
    return '{"ok":true}';
  elsif p_act = 'sent' then
    update public.album_orders set n = (p->>'n')::int, bytes = (p->>'bytes')::bigint where public.album_orders.job = o.job;
    update public.docs set data = jsonb_set(data, '{ord}', coalesce(data->'ord', '{}') || jsonb_build_object('n', (p->>'n')::int, 'bytes', (p->>'bytes')::bigint, 'files', 'in', 'filesTs', now_t)), updated_at = clock_timestamp() where path = 'co/ccf/jobs/' || o.job;
    return public._album_view(o.job);
  elsif p_act = 'say' then
    txt := left(trim(coalesce(p->>'text', '')), 2000);
    if txt = '' and p->>'ok' is distinct from 'true' then return '{"error":"text"}'; end if;
    if (select jsonb_array_length(coalesce(data->'ord'->'msgs', '[]')) from public.docs where path = 'co/ccf/jobs/' || o.job) >= 200 then return '{"error":"many"}'; end if;
    update public.docs set data = jsonb_set(data, '{ord}', coalesce(data->'ord', '{}') || jsonb_build_object('msgs', coalesce(data->'ord'->'msgs', '[]') || jsonb_build_object('ts', now_t, 'w', 'c', 'text', case when txt = '' then 'Approved. Everything is right.' else txt end), 'new', true, 'ok', case when p->>'ok' = 'true' then now_t else '' end)), updated_at = clock_timestamp() where path = 'co/ccf/jobs/' || o.job;
    return public._album_view(o.job);
  end if;
  return '{"error":"bad"}';
end $$;

-- the owner's side, with his PIN: accounts, a new PIN, closing an account, connecting an older job
create or replace function public.album_staff(p_act text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare w jsonb := public.office_who(); pin text; a text := p->>'acc';
begin
  if w is null then return '{"error":"signin"}'; end if;
  if (w->>'owner')::boolean is not true then return '{"error":"rights"}'; end if;
  if p_act = 'list' then return jsonb_build_object('list', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'phone', x.phone, 'country', x.country, 'kind', x.kind, 'company', x.brand->>'name', 'off', x.off, 'made', x.made, 'jobs', (select coalesce(jsonb_agg(o.job), '[]') from public.album_orders o where o.acc = x.id)) order by x.made desc) from public.album_accounts x), '[]'));
  elsif p_act in ('pin', 'add') then
    if p_act = 'add' then   -- a photographer the owner knows. A number that has an account already becomes one and gets a new PIN, so whoever opened it before is out
      pin := regexp_replace(regexp_replace(coalesce(p->>'phone', ''), '[^0-9]', '', 'g'), '^00', '');
      if length(pin) not between 8 and 15 or left(pin, 1) = '0' then return '{"error":"phone"}'; end if; if length(trim(coalesce(p->>'name', ''))) < 2 then return '{"error":"name"}'; end if;
      insert into public.album_accounts(id, phone, name, country, kind, pin_hash) values ('A' || encode(gen_random_bytes(6), 'hex'), pin, left(trim(p->>'name'), 80), left(trim(coalesce(p->>'country', '')), 60), 'pro', 'none')
        on conflict (phone) do update set kind = 'pro', name = excluded.name, off = false returning id into a;
    end if;
    loop pin := lpad((get_byte(gen_random_bytes(3), 0) * 65536 + get_byte(gen_random_bytes(3), 1) * 256 + get_byte(gen_random_bytes(3), 2))::text, 8, '0'); pin := right(pin, 6); exit when pin !~ '^(\d)\1+$'; end loop;
    update public.album_accounts set pin_hash = crypt(pin, gen_salt('bf')), tries = 0, locked = null where id = a; if not found then return '{"error":"gone"}'; end if;
    delete from public.album_sessions where acc = a; return jsonb_build_object('pin', pin, 'acc', a);
  elsif p_act = 'off' then
    update public.album_accounts set off = (p->>'off')::boolean where id = a; if (p->>'off')::boolean then delete from public.album_sessions where acc = a; end if; return '{"ok":true}';
  elsif p_act = 'normal' then update public.album_accounts set kind = 'home' where id = a; return '{"ok":true}';
  elsif p_act = 'link' then
    if not exists (select 1 from public.docs where path = 'co/ccf/jobs/' || (p->>'job')) or not exists (select 1 from public.album_accounts where id = a) then return '{"error":"gone"}'; end if;
    insert into public.album_orders(job, acc) values (p->>'job', a) on conflict (job) do update set acc = excluded.acc; return '{"ok":true}';
  elsif p_act = 'unlink' then delete from public.album_orders where job = p->>'job'; return '{"ok":true}';
  end if;
  return '{"error":"bad"}';
end $$;

revoke all on function public._album_me(public.album_accounts), public._album_view(text), public.album_brand(text), public.album_do(text, jsonb, text), public.album_staff(text, jsonb) from public, anon, authenticated;
grant execute on function public.album_do(text, jsonb, text) to service_role;
grant execute on function public.album_staff(text, jsonb) to authenticated;

-- The gallery page of the couples (locked part, sent links must keep working): the function exactly as it was live on 28 Dec 2026, plus one key at the end, 'brand'.
-- It is null for every gallery except one without our name (data.plain) whose job belongs to a photographer's account.
create or replace function public.gallery_open(p_g text) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $function$
declare r public.gallery;
begin
  select * into r from public.gallery where id = p_g;
  if not found or coalesce((r.data->>'closed')::boolean, false) then return null; end if;
  return jsonb_build_object(
    'g', jsonb_build_object('id', r.id, 'title', r.title, 'client', r.client, 'data', r.data, 'state', r.state),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'kind',i.kind,'name',i.name,'section',i.section,
                 'path',i.path,'thumb',i.thumb,'url',i.url,'w',i.w,'h',i.h) order by i.kind, i.sort, i.id)
               from public.gallery_item i where i.gallery_id = p_g and (i.path is not null or i.url is not null)), '[]'::jsonb),
    'picks', coalesce((select jsonb_agg(p.item_id) from public.gallery_pick p where p.gallery_id = p_g), '[]'::jsonb),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'item',n.item_id,'t',n.t,'x',n.x,'y',n.y,'body',n.body,
                 'author',n.author,'round',n.round,'done',n.done,'ts',n.ts) order by n.id)
               from public.gallery_note n where n.gallery_id = p_g), '[]'::jsonb),
    'links', coalesce((select jsonb_object_agg(k, j.data->'steps'->k->>'link')
               from public.docs j, unnest(array['notified','pdeliver','preview','vpreview','vdelivered']) k
               where j.path = 'co/ccf/jobs/' || r.job_id and coalesce(j.data->'steps'->k->>'link','') ~* '^https://'), '{}'::jsonb),
    'brand', case when r.data->>'plain' = 'true' then public.album_brand(r.job_id) end);
end $function$;
