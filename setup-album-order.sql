-- Album-only client link of Candid Cine Frame (album-order.html), 30 Dec 2026. Safe to run again.
-- One link and one PIN for one album job: quotation with an accept button, photos, total, album pages, invoice.
--
-- How it is protected:
--   * The table has no direct access for anybody, signed in or not. Everything goes through the two functions below.
--   * A client needs the long secret code AND the 6-digit PIN. 5 wrong PINs = locked for 15 minutes. A wrong code and a closed link answer the same.
--   * The client's function finds the job from the code itself, never from anything the page sends, so no other job can be asked for.
--   * _al_view lists every field the client may read. Job notes, team, studio log, PIN and unfinished totals are not in it.
--   * The studio's function answers only the owner and the managers the owner allows to change prices (settings.invEditors).
--   * It never writes to the money records. A payment the client tells us about waits until the studio enters it as usual.
-- It uses the gallery functions as they are (setup-gallery.sql) and changes none of the couples', gallery or quotation functions.

create table if not exists public.album_link (
  code         text primary key check (code ~ '^[a-z0-9]{24,60}$'),
  job_id       text not null unique,
  pin          text not null check (pin ~ '^[0-9]{6}$'),   -- readable for the studio's function only, so the PIN can be shown again
  active       boolean not null default true,
  fails        int not null default 0,
  locked_until timestamptz,
  d            jsonb not null default '{}'::jsonb,          -- the order: no, client, contact, title, size, due, valid, made, incl, p{rate,fee,crate,cfee}, copies, sheets, disc, acc, photos, tot, ok, prev, inv, told[], ask[], drive, log[]
  rev          int not null default 1,
  created_by   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.album_link enable row level security;
revoke all on public.album_link from public, anon, authenticated;

create or replace function public._al_n(v text) returns numeric language sql immutable as $$
  select case when v ~ '^-?[0-9]{1,12}(\.[0-9]{1,6})?$' then v::numeric else 0 end $$;

-- the prices an acceptance counts for
create or replace function public._al_key(d jsonb) returns text language sql immutable as $$
  select concat_ws('/', trim_scale(public._al_n(d->'p'->>'rate')), trim_scale(public._al_n(d->'p'->>'fee')), trim_scale(public._al_n(d->'p'->>'crate')), trim_scale(public._al_n(d->'p'->>'cfee'))) $$;

create or replace function public._al_sum(d jsonb) returns numeric language sql immutable as $$
  select trim_scale(public._al_n(d->>'sheets') * public._al_n(d->'p'->>'rate') + public._al_n(d->'p'->>'fee')
       + public._al_n(d->>'copies') * (public._al_n(d->>'sheets') * public._al_n(d->'p'->>'crate') + public._al_n(d->'p'->>'cfee'))
       - public._al_n(d->>'disc')) $$;

create or replace function public._al_today() returns text language sql stable as $$ select to_char(now() at time zone 'Asia/Colombo', 'YYYY-MM-DD') $$;

-- the job's gallery, where the studio puts the album pages
create or replace function public._al_gal(p_job text) returns public.gallery language sql stable security definer set search_path = public as $$
  select g.* from public.gallery g where g.job_id = p_job and coalesce(g.data->>'closed','') <> 'true' order by g.created_at limit 1 $$;

-- everything the client may see, and nothing else
create or replace function public._al_view(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare l public.album_link; d jsonb; g public.gallery; j jsonb; m jsonb; s jsonb; x jsonb; r int; v jsonb; extra numeric; lines jsonb := '[]'; tot numeric := 0;
begin
  select * into l from public.album_link where code = p_code;
  if not found then return null; end if;
  d := l.d; g := public._al_gal(l.job_id);
  select data into j from public.docs where path = 'co/ccf/jobs/' || l.job_id;
  select data into s from public.docs where path = 'co/ccf/cfg/settings';
  r := greatest(coalesce((g.state->'album'->>'round')::int, 1), 1);
  v := jsonb_build_object('no', d->>'no', 'client', d->>'client', 'contact', d->>'contact', 'title', d->>'title', 'size', d->>'size', 'due', d->>'due', 'valid', d->>'valid',
    'made', d->>'made', 'incl', d->>'incl', 'drive', d->>'drive', 'copies', public._al_n(d->>'copies'), 'key', public._al_key(d),
    'p', jsonb_build_object('rate', public._al_n(d->'p'->>'rate'), 'fee', public._al_n(d->'p'->>'fee'), 'crate', public._al_n(d->'p'->>'crate'), 'cfee', public._al_n(d->'p'->>'cfee')),
    'acc', nullif(d->'acc', 'null'), 'photos', nullif(d->'photos', 'null'), 'tot', nullif(d->'tot', 'null'), 'ok', nullif(d->'ok', 'null'),
    'ask', coalesce(d->'ask', '[]'), 'round', r, 'now', public.gallery_now(),
    'print', case when j->'steps' ? 'qc' then jsonb_build_object('ts', j->'steps'->'qc'->>'ts') end,
    'deliv', case when j->'steps' ? 'albumDone' then jsonb_build_object('ts', j->'steps'->'albumDone'->>'ts') end);
  -- sheets and discount stay with the studio until the total is sent
  if v->'tot' <> 'null' then v := v || jsonb_build_object('sheets', public._al_n(d->>'sheets'), 'disc', public._al_n(d->>'disc'), 'total', public._al_sum(d)); end if;
  -- album pages: only when the studio has shown them
  if nullif(d->'prev', 'null') is not null and g.id is not null then
    v := v || jsonb_build_object('prev', jsonb_build_object('ts', d->'prev'->>'ts', 'round', r),
      'pages', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'path', i.path, 'w', i.w, 'h', i.h) order by i.sort, i.id) from public.gallery_item i where i.gallery_id = g.id and i.kind = 'album' and i.path is not null), '[]'),
      'notes', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'item', n.item_id, 'x', n.x, 'y', n.y, 't', n.body, 'r', n.round) order by n.id)
        from public.gallery_note n join public.gallery_item i on i.id = n.item_id where n.gallery_id = g.id and i.kind = 'album' and n.author = 'client'), '[]'),
      'alb', case when j->'steps' ? 'confirmed' then jsonb_build_object('ts', j->'steps'->'confirmed'->>'ts', 'name', coalesce(nullif(d->>'albBy',''), nullif(d->>'contact',''), d->>'client')) end,
      'corr', case when g.state->'album'->>'sent' is not null and g.state->'album'->>'ok' is null then jsonb_build_object('ts', g.state->'album'->>'sent') end);
  end if;
  -- the invoice: read from the job's money record, once the studio has made it
  select data into m from public.docs where path = 'co/ccf/money/' || l.job_id;
  if nullif(d->'inv', 'null') is not null and coalesce(m->>'invoiceNo','') <> '' then
    lines := lines || jsonb_build_object('t', coalesce(nullif(m->>'pkgName',''), d->>'title'), 's', '', 'a', public._al_n(m->>'total') - public._al_n(m->>'pkgDisc'));
    tot := public._al_n(m->>'total') - public._al_n(m->>'pkgDisc');
    for x in select * from jsonb_array_elements(case when jsonb_typeof(m->'extras') = 'array' then m->'extras' else '[]' end) loop
      lines := lines || jsonb_build_object('t', x->>'desc', 's', case when public._al_n(x->>'qty') > 1 then (x->>'qty') || ' × ' || to_char(public._al_n(x->>'rate'), 'FM999,999,999') else '' end, 'a', public._al_n(x->>'amt'));
      tot := tot + public._al_n(x->>'amt');
    end loop;
    if public._al_n(j->>'albumSheets') > 0 then extra := greatest(public._al_n(j->'steps'->'design'->>'sheets') - public._al_n(j->>'albumSheets'), 0) * public._al_n(s->>'extraSheet');
      if extra > 0 then lines := lines || jsonb_build_object('t', 'Extra album sheets', 's', '', 'a', extra); tot := tot + extra; end if; end if;
    if public._al_n(m->>'disc') <> 0 then lines := lines || jsonb_build_object('t', 'Discount', 's', '', 'a', -public._al_n(m->>'disc')); tot := tot - public._al_n(m->>'disc'); end if;
    v := v || jsonb_build_object('inv', jsonb_build_object('no', m->>'invoiceNo', 'ts', d->'inv'->>'ts', 'po', d->'inv'->>'po', 'lines', lines, 'total', tot), 'bank', coalesce(s->>'invoiceBank', ''),
      'pays', coalesce((select jsonb_agg(jsonb_build_object('amt', public._al_n(p->>'amt'), 'date', left(p->>'ts', 10), 'ts', p->>'ts') order by p->>'ts') from jsonb_array_elements(case when jsonb_typeof(m->'pays') = 'array' then m->'pays' else '[]' end) p where coalesce(p->>'chk','') <> 'true'), '[]'),
      'told', coalesce((select jsonb_agg(t - 'by') from jsonb_array_elements(case when jsonb_typeof(d->'told') = 'array' then d->'told' else '[]' end) t), '[]'));
  end if;
  return v;
end $$;

-- a line in the owner's "Needs you", 40 a day for one link at most
create or replace function public._al_tell(l public.album_link, p_title text, p_detail text) returns void
language plpgsql security definer set search_path = public as $$
declare k text := 'AL' || substr(md5(l.code), 1, 8); now_t text := public.gallery_now();
begin
  if (select count(*) from public.docs where coll = 'co/ccf/ownerq' and path like 'co/ccf/ownerq/' || k || '%' and updated_at > now() - interval '1 day') >= 40 then return; end if;
  insert into public.docs(path, coll, data, ts, updated_at) values ('co/ccf/ownerq/' || k || substr(md5(random()::text || clock_timestamp()::text), 1, 8), 'co/ccf/ownerq', jsonb_build_object(
    'title', '📖 ' || coalesce(l.d->>'client', 'Album link') || ': ' || p_title, 'detail', left(p_detail, 400), 'kind', 'ask', 'tab', 'jobs', 'sub', '', 'by', 'client', 'byName', 'Album link', 'ts', now_t, 'status', 'open'), now_t, now());
end $$;

-- What a client can do. Every answer is the client's own page again, or {"error": word}.
create or replace function public.album_link_client(p_code text, p_pin text, p_act text default 'open', p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare l public.album_link; o jsonb; g public.gallery; st jsonb; now_t text := public.gallery_now(); nm text; t text; n numeric; acc boolean; okd boolean; say text; tell text; more text := '';
begin
  if coalesce(p_code,'') !~ '^[a-z0-9]{24,60}$' then return '{"error":"closed"}'; end if;
  if length(coalesce(p,'{}')::text) > 6000 then return '{"error":"long"}'; end if;
  select * into l from public.album_link where code = p_code for update;
  if not found or not l.active then return '{"error":"closed"}'; end if;
  if l.locked_until > now() then return '{"error":"wait"}'; end if;
  if l.pin is distinct from p_pin then
    if l.fails + 1 >= 5 then update public.album_link set fails = 0, locked_until = now() + interval '15 minutes' where code = p_code; return '{"error":"wait"}'; end if;
    update public.album_link set fails = fails + 1 where code = p_code; return '{"error":"pin"}';
  end if;
  if l.fails > 0 or l.locked_until is not null then update public.album_link set fails = 0, locked_until = null where code = p_code; end if;
  if p_act = 'open' then return public._al_view(p_code); end if;

  p := coalesce(p, '{}'); o := l.d; st := o; nm := left(btrim(coalesce(p->>'name','')), 80);
  acc := coalesce(o->'acc'->>'key' = public._al_key(o), false);
  okd := acc and nullif(o->'tot','null') is not null and coalesce(public._al_n(o->'ok'->>'total') = public._al_sum(o) and o->'ok'->>'total' is not null, false);
  if p_act = 'acc' then
    if acc then return public._al_view(p_code); end if;
    if length(nm) < 2 then return '{"error":"name"}'; end if;
    if coalesce(o->>'valid','') <> '' and o->>'valid' < public._al_today() then return '{"error":"ended"}'; end if;
    if p->>'key' is distinct from public._al_key(o) then return '{"error":"changed"}'; end if;
    o := o || jsonb_build_object('acc', jsonb_build_object('name', nm, 'po', left(btrim(coalesce(p->>'po','')), 60), 'ts', now_t, 'key', public._al_key(o)));
    say := nm || ' accepted the quotation'; tell := 'accepted the quotation ' || coalesce(o->>'no',''); more := 'By ' || nm || coalesce(', order number ' || nullif(btrim(p->>'po'),''), '');
  elsif p_act = 'copies' then
    n := public._al_n(p->>'n'); if n < 0 or n > 20 or n <> trunc(n) then return '{"error":"number"}'; end if;
    if okd or (acc and nullif(o->'tot','null') is null) then return '{"error":"changed"}'; end if;
    o := o || jsonb_build_object('copies', n); if n is distinct from public._al_n(l.d->>'copies') then say := 'Extra copies: ' || n; end if;
  elsif p_act = 'ok' then
    if okd then return public._al_view(p_code); end if;
    if length(nm) < 2 then return '{"error":"name"}'; end if;
    if not acc or nullif(o->'tot','null') is null or public._al_n(p->>'total') is distinct from public._al_sum(o) then return '{"error":"changed"}'; end if;
    o := o || jsonb_build_object('ok', jsonb_build_object('name', nm, 'ts', now_t, 'total', public._al_sum(o)));
    say := nm || ' confirmed the total of Rs ' || to_char(public._al_sum(o), 'FM999,999,999'); tell := 'confirmed the total'; more := 'Rs ' || to_char(public._al_sum(o), 'FM999,999,999') || ', by ' || nm;
  elsif p_act = 'ask' then
    t := left(btrim(coalesce(p->>'t','')), 1000); if t = '' then return '{"error":"text"}'; end if;
    if jsonb_array_length(coalesce(o->'ask','[]')) >= 40 then return '{"error":"many"}'; end if;
    o := o || jsonb_build_object('ask', jsonb_build_array(jsonb_build_object('t', t, 'ts', now_t, 'done', false)) || coalesce(o->'ask','[]')); say := 'Asked: ' || left(t, 80); tell := 'asked something'; more := t;
  elsif p_act = 'photos' then
    t := left(btrim(coalesce(p->>'link','')), 600); if t <> '' and t !~* '^https://[^\s"''<>]+\.[^\s"''<>]+$' then return '{"error":"link"}'; end if;
    o := o || jsonb_build_object('photos', jsonb_build_object('link', t, 'cover', left(coalesce(p->>'cover',''), 60), 'note', left(btrim(coalesce(p->>'note','')), 600), 'ts', now_t)); say := 'Photos shared'; tell := 'shared the photos'; more := 'Look at the photos, count the sheets, then send the total.';
  elsif p_act = 'pay' then
    n := public._al_n(p->>'amt'); if n <= 0 or n > 100000000 then return '{"error":"number"}'; end if;
    if coalesce(p->>'date','') !~ '^\d{4}-\d{2}-\d{2}$' or p->>'date' > public._al_today() then return '{"error":"date"}'; end if;
    if nullif(o->'inv','null') is null then return '{"error":"changed"}'; end if;
    if jsonb_array_length(coalesce(o->'told','[]')) >= 30 then return '{"error":"many"}'; end if;
    o := o || jsonb_build_object('told', coalesce(o->'told','[]') || jsonb_build_array(jsonb_build_object('id', substr(md5(random()::text || now_t), 1, 10), 'amt', n, 'date', p->>'date', 'ref', left(btrim(coalesce(p->>'ref','')), 60), 'ts', now_t, 'ok', false)));
    say := 'Says paid: Rs ' || to_char(n, 'FM999,999,999'); tell := 'says it has paid'; more := 'Rs ' || to_char(n, 'FM999,999,999') || ' on ' || (p->>'date') || coalesce(', reference ' || nullif(btrim(p->>'ref'),''), '') || '. Look in the bank first.';
  elsif p_act in ('note', 'nodel', 'corr', 'albok') then
    if nullif(o->'prev','null') is null then return '{"error":"changed"}'; end if;
    g := public._al_gal(l.job_id); if g.id is null then return '{"error":"changed"}'; end if;
    if exists (select 1 from public.docs where path = 'co/ccf/jobs/' || l.job_id and data->'steps' ? 'confirmed') then return public._al_view(p_code); end if;
    -- the studio took the confirmation back in the job: the pages are open again
    if g.state->'album'->>'ok' is not null then update public.gallery set state = state || jsonb_build_object('album', jsonb_build_object('round', coalesce((g.state->'album'->>'round')::int, 1))) where id = g.id; g.state := '{}'; end if;
    if g.state->'album'->>'sent' is not null then return '{"error":"changed"}'; end if;
    if p_act = 'note' then
      t := btrim(coalesce(p->>'t','')); if t = '' or length(t) > 800 then return '{"error":"text"}'; end if;
      if not exists (select 1 from public.gallery_item where id = public._al_n(p->>'item') and gallery_id = g.id and kind = 'album') then return '{"error":"changed"}'; end if;
      if (select count(*) from public.gallery_note where gallery_id = g.id) >= 400 then return '{"error":"many"}'; end if;
      perform public.gallery_note_add(g.id, public._al_n(p->>'item')::bigint, null, case when p->>'x' ~ '^[0-9.]{1,8}$' then public._al_n(p->>'x') end, case when p->>'y' ~ '^[0-9.]{1,8}$' then public._al_n(p->>'y') end, t);
    elsif p_act = 'nodel' then perform public.gallery_note_del(g.id, public._al_n(p->>'id')::bigint);
    else
      select count(*) into n from public.gallery_note x join public.gallery_item i on i.id = x.item_id where x.gallery_id = g.id and i.kind = 'album' and x.author = 'client'
        and x.round = coalesce((select (state->'album'->>'round')::int from public.gallery where id = g.id), 1);
      if (p_act = 'corr') = (n = 0) then return '{"error":"notes"}'; end if;
      perform public.gallery_send(g.id, case when p_act = 'corr' then 'album_changes' else 'album_ok' end);
      if p_act = 'corr' then t := n || ' correction' || case when n > 1 then 's' else '' end; say := t || ' sent'; tell := 'sent ' || t; more := 'Open the album order to change the pages.';
      else o := o || jsonb_build_object('albBy', coalesce(o->'ok'->>'name', o->'acc'->>'name', o->>'contact', '')); say := 'Album confirmed'; tell := 'confirmed the album'; more := 'It can go to print.'; end if;
    end if;
  else return '{"error":"act"}'; end if;

  if say is not null then o := o || jsonb_build_object('log', jsonb_path_query_array(jsonb_build_array(jsonb_build_object('t', now_t, 'who', 'Client', 'x', say)) || coalesce(o->'log','[]'), '$[0 to 59]')); end if;
  if o is distinct from st then update public.album_link set d = o, rev = rev + 1, updated_at = now() where code = p_code; end if;
  if tell is not null then perform public._al_tell(l, tell, more); end if;
  return public._al_view(p_code);
end $$;

-- The studio's side: the owner, and the managers the owner allows to change prices and invoices (Settings).
create or replace function public.album_link_staff(p_act text, p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w text := public.pin_who(); l public.album_link; g public.gallery; r int;
begin
  if w = '' then return '{"error":"signin"}'; end if;
  if split_part(w, '|', 1) <> 'owner' and not (split_part(w, '|', 1) = 'manager' and exists (select 1 from public.docs where path = 'co/ccf/cfg/settings' and data->'invEditors' ? split_part(w, '|', 2))) then return '{"error":"rights"}'; end if;
  if length(coalesce(p,'{}')::text) > 200000 then return '{"error":"long"}'; end if;
  if p_act = 'make' then
    if not exists (select 1 from public.docs where path = 'co/ccf/jobs/' || (p->>'job')) or coalesce(p->>'job','') = '' then return '{"error":"job"}'; end if;
    if coalesce(p->>'code','') !~ '^[a-z0-9]{24,60}$' or coalesce(p->>'pin','') !~ '^[0-9]{6}$' or jsonb_typeof(p->'d') is distinct from 'object' then return '{"error":"bad"}'; end if;
    insert into public.album_link(code, job_id, pin, d, created_by) values (p->>'code', p->>'job', p->>'pin', p->'d', split_part(w, '|', 2)) on conflict do nothing;
  elsif p_act <> 'list' then
    select * into l from public.album_link where job_id = p->>'job' for update;
    if not found then return '{"error":"job"}'; end if;
    if p_act = 'save' then
      if l.rev is distinct from (p->>'rev')::int then return '{"error":"stale"}'; end if;
      if jsonb_typeof(p->'d') is distinct from 'object' or public._al_sum(p->'d') < 0 then return '{"error":"bad"}'; end if;
      update public.album_link set d = p->'d', rev = rev + 1, updated_at = now() where code = l.code;
    elsif p_act = 'pin' then
      if coalesce(p->>'pin','') !~ '^[0-9]{6}$' then return '{"error":"bad"}'; end if;
      update public.album_link set pin = p->>'pin', fails = 0, locked_until = null, updated_at = now() where code = l.code;
    elsif p_act = 'on' then update public.album_link set active = (p->>'on') = 'true', updated_at = now() where code = l.code;
    elsif p_act in ('show', 'change', 'open') then
      -- show: the client sees the pages. change: hide them and start the next round. open: take back a confirmation, same round.
      g := public._al_gal(l.job_id);
      if p_act = 'show' and not exists (select 1 from public.gallery_item where gallery_id = g.id and kind = 'album' and path is not null) then return '{"error":"pages"}'; end if;
      r := greatest(coalesce((g.state->'album'->>'round')::int, 1), 1) + case when p_act = 'change' then 1 else 0 end;
      if g.id is not null and (p_act <> 'show' or g.state->'album'->>'sent' is not null) then
        update public.gallery set state = state || jsonb_build_object('album', jsonb_build_object('round', r)), updated_at = now() where id = g.id; end if;
      if p_act <> 'open' then update public.album_link set d = d || jsonb_build_object('prev', case when p_act = 'show' then jsonb_build_object('ts', public.gallery_now()) end), rev = rev + 1, updated_at = now() where code = l.code; end if;
    else return '{"error":"act"}'; end if;
  end if;
  return jsonb_build_object('list', coalesce((select jsonb_agg(jsonb_build_object('job', a.job_id, 'code', a.code, 'pin', a.pin, 'on', a.active, 'd', a.d, 'rev', a.rev, 'made', a.created_at,
    'g', (select jsonb_build_object('id', x.id, 'round', greatest(coalesce((x.state->'album'->>'round')::int, 1), 1), 'sent', x.state->'album'->>'sent', 'ok', x.state->'album'->>'ok', 'notes', x.state->'album'->>'notes',
      'pages', (select count(*) from public.gallery_item i where i.gallery_id = x.id and i.kind = 'album' and i.path is not null)) from public._al_gal(a.job_id) x where x.id is not null)) order by a.created_at desc) from public.album_link a), '[]'));
end $$;

revoke all on function public._al_n(text), public._al_key(jsonb), public._al_sum(jsonb), public._al_today(), public._al_gal(text), public._al_view(text), public._al_tell(public.album_link, text, text),
  public.album_link_client(text, text, text, jsonb), public.album_link_staff(text, jsonb) from public, anon, authenticated;
grant execute on function public.album_link_client(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.album_link_staff(text, jsonb) to authenticated;
