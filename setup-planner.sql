-- Candid Cine Frame wedding planner v3 (couple.html, vendor-time.html, couple-desk.html), 23 Dec 2026.
-- NOT YET APPLIED to the live database. Run setup-couple.sql first. Safe to run again.
--
-- Only ADDS things. couple_check, couple_open, couple_save and couple_make are not changed, so the
-- page couples use today keeps working before, during and after this script.
--   couple_put            save ONE item, so two relatives typing together cannot wipe each other's work
--   couple_more           extra details for the new page (tradition, vendor answers, approvals, unread chat)
--   couple_file_*         face photos, mood board pictures, chat photos, PDFs and voice notes
--   couple_chat_*         help chat, couple's side
--   couple_vendor_*       a vendor's own small page: only their time and place
--   couple_agree          terms / album / film approvals, saved with the server's date and time
--   couple_desk_*         the studio's side (signed-in studio only)
--   couple_log            who changed what, old and new (only the owner reads it)
--   couple_opts           the owner's switches: every optional part starts locked
-- Needs setup-pin.sql of the management app (function _pin_is_owner), live since 23 Dec 2026.
-- One thing is closed: the table of links and hashed PINs could be read by every signed-in device. No page needs that.
-- The tables cannot be read directly by anyone from outside; everything goes through these functions.

-- ---------- tables ----------
create table if not exists public.couple_file (
  id uuid primary key default gen_random_uuid(),
  code text not null references public.couple_links(code) on delete cascade,
  kind text not null, name text, mime text not null, bytes bytea not null,
  created_at timestamptz not null default now(), created_by text);
create index if not exists couple_file_code on public.couple_file(code);
create table if not exists public.couple_chat (
  id bigint generated always as identity primary key,
  code text not null references public.couple_links(code) on delete cascade,
  side text not null check (side in ('couple','studio')),
  by_name text, body text not null default '', file_id uuid references public.couple_file(id) on delete set null,
  at timestamptz not null default now(), read_at timestamptz);
create index if not exists couple_chat_code on public.couple_chat(code, id);
create table if not exists public.couple_vendor (
  key text primary key,
  code text not null references public.couple_links(code) on delete cascade,
  vid text not null, status text not null default 'sent', slot jsonb,
  t_from text, t_to text, note text, seen_at timestamptz, answered_at timestamptz,
  created_at timestamptz not null default now(), unique (code, vid));
create table if not exists public.couple_approval (
  id bigint generated always as identity primary key,
  code text not null references public.couple_links(code) on delete cascade,
  kind text not null, action text not null, version text, note text, by_name text,
  at timestamptz not null default now());
create index if not exists couple_approval_code on public.couple_approval(code, id);
create table if not exists public.couple_log (
  id bigint generated always as identity primary key,
  code text references public.couple_links(code) on delete cascade,
  section text not null, item text, old jsonb, new jsonb, by_name text, at timestamptz not null default now());
create index if not exists couple_log_code on public.couple_log(code, id);
create table if not exists public.couple_opts (
  id int primary key default 1 check (id = 1), data jsonb not null default '{}'::jsonb);
insert into public.couple_opts(id) values (1) on conflict do nothing;
alter table public.couple_log      enable row level security;
alter table public.couple_opts     enable row level security;
revoke all on public.couple_log, public.couple_opts from public, anon, authenticated;
revoke all on public.couple_links from anon, authenticated;
alter table public.couple_file     enable row level security;
alter table public.couple_chat     enable row level security;
alter table public.couple_vendor   enable row level security;
alter table public.couple_approval enable row level security;
revoke all on public.couple_file, public.couple_chat, public.couple_vendor, public.couple_approval from public, anon, authenticated;

-- Older items were saved without an id: give each one an id, once.
update public.couple_data d set data = (
  select coalesce(jsonb_agg(case when x ? 'id' then x else x || jsonb_build_object('id', substr(md5(random()::text || n),1,10)) end order by n), '[]'::jsonb)
  from jsonb_array_elements(d.data) with ordinality as e(x, n))
where jsonb_typeof(d.data) = 'array'
  and exists (select 1 from jsonb_array_elements(d.data) x where jsonb_typeof(x) = 'object' and not x ? 'id');

-- ---------- the owner's switches: locked until the owner turns them on ----------
create or replace function public.couple_opt(p_key text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select data->>p_key = 'on' from public.couple_opts where id = 1), false) $$;
create or replace function public.couple_num(p_key text, p_default int) returns int language sql stable security definer set search_path = public as $$
  select coalesce((select (data->>p_key)::int from public.couple_opts where id = 1), p_default) $$;
-- What the pages may show: the switched-on parts, and the numbers used in the terms.
create or replace function public.couple_opts_public() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', coalesce((select jsonb_agg(k) from jsonb_each_text((select data from public.couple_opts where id = 1)) e(k,v) where v = 'on'), '[]'::jsonb),
    'chooseDays', public.couple_num('chooseDays', 30),
    'termsText', (select data->'termsText' from public.couple_opts where id = 1), 'termsV', (select 'own-' || left(md5(data->>'termsText'),8) from public.couple_opts where id = 1 and data ? 'termsText'),
    'balanceDays', coalesce((c.s->>'balanceDays')::int, 14), 'filmDays', coalesce((c.s->>'videoDays')::int, 60), 'albumDays', coalesce((c.s->>'albumDays')::int, 60))
  from (select (select data from public.docs where path = 'co/ccf/cfg/settings') s) c $$;

-- ---------- change history: every save, old and new, one line for each item ----------
create or replace function public.couple_log_save() returns trigger language plpgsql security definer set search_path = public as $$
declare o jsonb := case when tg_op = 'UPDATE' then old.data end;
begin
  if o is not distinct from new.data then return null; end if;
  if jsonb_typeof(new.data) = 'array' then
    insert into public.couple_log(code, section, item, old, new, by_name)
    select new.code, new.section, coalesce(a.x->>'id', b.x->>'id'), a.x, b.x, new.updated_by
    from (select x from jsonb_array_elements(case when jsonb_typeof(o) = 'array' then o else '[]'::jsonb end) x) a
    full join (select x from jsonb_array_elements(new.data) x) b on a.x->>'id' = b.x->>'id'
    where a.x is distinct from b.x;
  elsif new.data <> '{}'::jsonb then
    insert into public.couple_log(code, section, old, new, by_name) values (new.code, new.section, nullif(o,'{}'::jsonb), new.data, new.updated_by);
  end if;
  return null;
end $$;
drop trigger if exists couple_log_save on public.couple_data;
create trigger couple_log_save after insert or update on public.couple_data for each row execute function public.couple_log_save();

-- Five wrong PINs on a couple's page: a line in the management app's log, like a staff PIN.
create or replace function public.couple_log_lock() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity_log(ts, co, who, device, action, detail) values (now(), 'ccf', 'couple', 'server', 'blocked',
    'Couple page of job ' || new.job_id || ' · 5 wrong PINs, locked for 15 minutes');
  return null;
end $$;
drop trigger if exists couple_log_lock on public.couple_links;
create trigger couple_log_lock after update on public.couple_links for each row
  when (new.locked_until is not null and new.locked_until is distinct from old.locked_until) execute function public.couple_log_lock();

-- ---------- the planner ----------
-- List sections: p_id = the item, p_data = the item (null deletes it).
-- Single-form sections (about, times, social): p_id null, p_data = only the fields that changed.
create or replace function public.couple_put(p_code text, p_pin text, p_section text, p_id text, p_data jsonb, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare jid text; cur jsonb; nxt jsonb; one boolean := p_section in ('about','times','social');
begin
  jid := public.couple_check(p_code, p_pin);
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  if not one and p_section not in ('people','places','vendors','schedule','style','legs','party') then return jsonb_build_object('error','section'); end if;
  if p_data is not null and jsonb_typeof(p_data) <> 'object' then return jsonb_build_object('error','data'); end if;
  if not one and coalesce(p_id,'') !~ '^[A-Za-z0-9_-]{3,40}$' then return jsonb_build_object('error','id'); end if;
  if p_section = 'places' and p_data is null and exists (
    select 1 from public.couple_data d cross join lateral jsonb_array_elements(case when jsonb_typeof(d.data) = 'array' then d.data else '[]'::jsonb end) x
    where d.code = p_code and d.section in ('legs','vendors','schedule') and p_id in (x->>'from', x->>'to', x->>'place')) then
    return jsonb_build_object('error','used'); end if;
  insert into public.couple_data(code, section, data) values (p_code, p_section, case when one then '{}'::jsonb else '[]'::jsonb end) on conflict do nothing;
  select data into cur from public.couple_data where code = p_code and section = p_section for update;
  if one then
    nxt := (case when jsonb_typeof(cur) = 'object' then cur else '{}'::jsonb end) || coalesce(p_data,'{}'::jsonb);
  else
    if jsonb_typeof(cur) <> 'array' then cur := '[]'::jsonb; end if;
    if p_data is null then
      select coalesce(jsonb_agg(x order by n),'[]'::jsonb) into nxt from jsonb_array_elements(cur) with ordinality e(x,n) where x->>'id' is distinct from p_id;
    elsif exists (select 1 from jsonb_array_elements(cur) x where x->>'id' = p_id) then
      select jsonb_agg(case when x->>'id' = p_id then x || p_data || jsonb_build_object('id',p_id) else x end order by n) into nxt from jsonb_array_elements(cur) with ordinality e(x,n);
    else
      if jsonb_array_length(cur) >= 400 then return jsonb_build_object('error','full'); end if;
      nxt := cur || jsonb_build_array(p_data || jsonb_build_object('id',p_id));
    end if;
  end if;
  if length(nxt::text) > 200000 then return jsonb_build_object('error','full'); end if;
  update public.couple_data set data = nxt, updated_at = now(), updated_by = left(coalesce(p_by,''),60) where code = p_code and section = p_section;
  return jsonb_build_object('ok', true, 'data', nxt);
end $$;

-- The time and place a vendor is asked for, from the couple's own lists.
create or replace function public.couple_vendor_slot(p_code text, p_vid text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('date', v->>'date', 'from', v->>'from', 'to', v->>'to', 'place', coalesce(p->>'label',''),
                            'addr', coalesce(p->>'addr',''), 'room', coalesce(p->>'room',''), 'ask', coalesce(v->>'ask',''))
  from public.couple_data d cross join lateral jsonb_array_elements(d.data) v
  left join lateral (select x p from public.couple_data q, jsonb_array_elements(q.data) x
                     where q.code = p_code and q.section = 'places' and x->>'id' = v->>'place' limit 1) pl on true
  where d.code = p_code and d.section = 'vendors' and v->>'id' = p_vid limit 1;
$$;

-- The lines behind Package, Paid and Balance. Nothing when the studio hides money for this couple.
create or replace function public.couple_money_lines(p_job text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare j jsonb; m jsonb; s jsonb; sheets numeric := 0;
begin
  select data into j from public.docs where path = 'co/ccf/jobs/' || p_job;
  select data into m from public.docs where path = 'co/ccf/money/' || p_job;
  select data into s from public.docs where path = 'co/ccf/cfg/settings';
  if m is null or coalesce((j->'couple'->>'hideMoney')::boolean,false) then return null; end if;
  if coalesce((j->>'albumSheets')::numeric,0) > 0 then
    sheets := greatest(0, coalesce((j->'steps'->'design'->>'sheets')::numeric,0) - (j->>'albumSheets')::numeric); end if;
  return jsonb_build_object(
    'bill', jsonb_build_array(jsonb_build_object('what', coalesce(nullif(m->>'pkgName',''), 'Package'), 'amt', coalesce((m->>'total')::numeric,0)))
      || case when coalesce((m->>'pkgDisc')::numeric,0) <> 0 then jsonb_build_array(jsonb_build_object('what','Package discount','amt', -(m->>'pkgDisc')::numeric)) else '[]' end
      || coalesce((select jsonb_agg(jsonb_build_object('what', coalesce(nullif(x->>'desc',''),'Extra'), 'amt', coalesce((x->>'amt')::numeric,0)) order by n) from jsonb_array_elements(coalesce(m->'extras','[]')) with ordinality e(x,n)), '[]')
      || case when sheets > 0 then jsonb_build_array(jsonb_build_object('what','Extra album sheets','amt', sheets * coalesce((s->>'extraSheet')::numeric,0))) else '[]' end
      || case when coalesce((m->>'disc')::numeric,0) <> 0 then jsonb_build_array(jsonb_build_object('what','Discount','amt', -(m->>'disc')::numeric)) else '[]' end,
    'pays', coalesce((select jsonb_agg(jsonb_build_object('at', x->>'ts', 'how', x->>'method', 'no', x->'rno', 'amt', coalesce((x->>'amt')::numeric,0)) order by n)
      from jsonb_array_elements(coalesce(m->'pays','[]')) with ordinality e(x,n)), '[]'::jsonb));
end $$;

-- The crew's day from CCF Shoot, for the couple to look at: places with pins, and after the wedding the planned times.
-- Only names of parts and times leave here: no crew notes, names, phone numbers or arrival times, and nothing marked "not covered".
create or replace function public.couple_shoot_day(p_job text)
returns jsonb language sql stable security definer set search_path = public as $$
  with o as (select s.data d from public.docs s, public.docs j where j.path = 'co/ccf/jobs/' || p_job and s.path like 'co/ccf/shoot/orders/%'
               and nullif(j.data->>'no','') is not null and s.data->>'orderNumber' = j.data->>'no'),
  v as (select x, n from o, jsonb_array_elements(case when jsonb_typeof(d->'venues') = 'array' then d->'venues' else '[]' end) with ordinality e(x,n)),
  t as (select coalesce(nullif(x->>'day',''), d->>'date') as day, x->>'time' as at, btrim(regexp_replace(split_part(split_part(x->>'title',' — ',1),' – ',1), '\s*\([^)]*\)', '', 'g')) as title
          from o, jsonb_array_elements(case when jsonb_typeof(d->'schedule') = 'array' then d->'schedule' else '[]' end) x where coalesce(x->>'cover','') <> 'skip' and x->>'time' ~ '^\d\d:\d\d$')
  select case when exists (select 1 from o) then jsonb_build_object(
    'places', coalesce((select jsonb_agg(jsonb_build_object('label', x->'label', 'name', x->'name', 'map', x->'map', 'lat', x->'lat', 'lng', x->'lng') order by n) from v), '[]'::jsonb),
    'times', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'time', at, 'title', case when title = upper(title) then upper(left(title,1)) || lower(substr(title,2)) else title end) order by day, at)
       from t where title <> '' and day < to_char(now() at time zone 'Asia/Colombo','YYYY-MM-DD')), '[]'::jsonb)) end $$;

create or replace function public.couple_more(p_code text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare jid text;
begin
  jid := public.couple_check(p_code, p_pin);
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  return jsonb_build_object(
    'opts', public.couple_opts_public(), 'lines', public.couple_money_lines(jid), 'shoot', public.couple_shoot_day(jid),
    'style', (select data->>'style' from public.docs where path = 'co/ccf/jobs/' || jid),
    'unread', (select count(*) from public.couple_chat where code = p_code and side = 'studio' and read_at is null),
    'vendors', coalesce((select jsonb_object_agg(vid, jsonb_build_object('key', key, 'from', t_from, 'to', t_to, 'note', note, 'seen', seen_at, 'at', answered_at,
         'status', case when answered_at is not null and slot is distinct from public.couple_vendor_slot(p_code, vid) then 'changed' else status end))
       from public.couple_vendor where code = p_code), '{}'::jsonb),
    'approvals', coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'action',action,'version',version,'note',note,'by',by_name,'at',at) order by id)
       from public.couple_approval where code = p_code), '[]'::jsonb));
end $$;

-- ---------- files ----------
create or replace function public.couple_file_store(p_code text, p_kind text, p_name text, p_mime text, p_b64 text, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare b bytea; fid uuid; used bigint;
begin
  if p_kind not in ('face','mood','chat') then return jsonb_build_object('error','kind'); end if;
  if (p_kind = 'chat' and not public.couple_opt('chat')) or (p_mime like 'audio/%' and not (p_kind = 'chat' and public.couple_opt('voice'))) then return jsonb_build_object('error','off'); end if;
  if p_mime not in ('image/jpeg','image/png','image/webp','application/pdf','audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/aac') then return jsonb_build_object('error','type'); end if;
  if length(coalesce(p_b64,'')) = 0 or length(p_b64) > 4200000 then return jsonb_build_object('error','big'); end if;
  begin b := decode(p_b64,'base64'); exception when others then return jsonb_build_object('error','data'); end;
  perform pg_advisory_xact_lock(hashtext('couple_file' || p_code));
  select coalesce(sum(octet_length(bytes)),0) into used from public.couple_file where code = p_code;
  if used + octet_length(b) > public.couple_num('fileMb', 40) * 1000000::bigint then return jsonb_build_object('error','full'); end if;
  insert into public.couple_file(code, kind, name, mime, bytes, created_by)
  values (p_code, p_kind, left(coalesce(p_name,''),120), p_mime, b, left(coalesce(p_by,''),60)) returning id into fid;
  return jsonb_build_object('ok', true, 'id', fid);
end $$;
create or replace function public.couple_file_add(p_code text, p_pin text, p_kind text, p_name text, p_mime text, p_b64 text, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare jid text := public.couple_check(p_code, p_pin);
begin
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  return public.couple_file_store(p_code, p_kind, p_name, p_mime, p_b64, p_by);
end $$;
create or replace function public.couple_file_read(p_code text, p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', id, 'name', name, 'mime', mime, 'b64', translate(encode(bytes,'base64'), E'\n', '')) from public.couple_file where code = p_code and id = p_id;
$$;
create or replace function public.couple_file_get(p_code text, p_pin text, p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare jid text := public.couple_check(p_code, p_pin);
begin
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  return coalesce(public.couple_file_read(p_code, p_id), jsonb_build_object('error','gone'));
end $$;
-- Families can remove a face or mood picture. Chat files stay with the chat.
create or replace function public.couple_file_del(p_code text, p_pin text, p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare jid text := public.couple_check(p_code, p_pin);
begin
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  delete from public.couple_file where code = p_code and id = p_id and kind in ('face','mood');
  return jsonb_build_object('ok', found);
end $$;

-- ---------- help chat ----------
create or replace function public.couple_chat_rows(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by (x->>'id')::bigint), '[]'::jsonb) from (
    select jsonb_build_object('id', c.id, 'side', c.side, 'by', c.by_name, 'body', c.body, 'at', c.at, 'read', c.read_at is not null,
             'file', case when f.id is null then null else jsonb_build_object('id', f.id, 'name', f.name, 'mime', f.mime) end) x
    from public.couple_chat c left join public.couple_file f on f.id = c.file_id
    where c.code = p_code order by c.id desc limit 300) t;
$$;
create or replace function public.couple_chat_get(p_code text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare jid text := public.couple_check(p_code, p_pin);
begin
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  update public.couple_chat set read_at = now() where code = p_code and side = 'studio' and read_at is null;
  return jsonb_build_object('ok', true, 'rows', public.couple_chat_rows(p_code));
end $$;
create or replace function public.couple_chat_send(p_code text, p_pin text, p_body text, p_file uuid, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare jid text := public.couple_check(p_code, p_pin); t text := left(trim(coalesce(p_body,'')), 4000);
begin
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  if not public.couple_opt('chat') then return jsonb_build_object('error','off'); end if;
  if t = '' and p_file is null then return jsonb_build_object('error','empty'); end if;
  if p_file is not null and not exists (select 1 from public.couple_file where id = p_file and code = p_code) then return jsonb_build_object('error','file'); end if;
  if (select count(*) from public.couple_chat where code = p_code and side = 'couple' and at > now() - interval '1 hour') >= 120 then return jsonb_build_object('error','slow'); end if;
  insert into public.couple_chat(code, side, by_name, body, file_id) values (p_code, 'couple', left(coalesce(p_by,''),60), t, p_file);
  return jsonb_build_object('ok', true, 'rows', public.couple_chat_rows(p_code));
end $$;

-- ---------- vendors ----------
create or replace function public.couple_vendor_link(p_code text, p_pin text, p_vid text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare jid text := public.couple_check(p_code, p_pin); k text;
begin
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  if not public.couple_opt('vendor') then return jsonb_build_object('error','off'); end if;
  if public.couple_vendor_slot(p_code, p_vid) is null then return jsonb_build_object('error','gone'); end if;
  insert into public.couple_vendor(key, code, vid) values (encode(gen_random_bytes(16),'hex'), p_code, p_vid) on conflict (code, vid) do nothing;
  select key into k from public.couple_vendor where code = p_code and vid = p_vid;
  return jsonb_build_object('ok', true, 'key', k);
end $$;
-- What a vendor sees: the couple's names, their own role, time and place, and their answer. Nothing else.
create or replace function public.couple_vendor_open(p_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.couple_vendor; v jsonb; s jsonb; j jsonb;
begin
  if p_key is null or length(p_key) < 32 or not public.couple_opt('vendor') then return null; end if;
  select x.* into r from public.couple_vendor x join public.couple_links l on l.code = x.code and l.active where x.key = p_key;
  if not found then return null; end if;
  s := public.couple_vendor_slot(r.code, r.vid);
  if s is null then return null; end if;
  select x into v from public.couple_data d, jsonb_array_elements(d.data) x where d.code = r.code and d.section = 'vendors' and x->>'id' = r.vid;
  select d.data into j from public.docs d join public.couple_links l on d.path = 'co/ccf/jobs/' || l.job_id where l.code = r.code;
  update public.couple_vendor set seen_at = coalesce(seen_at, now()) where key = p_key;
  return jsonb_build_object('opts', public.couple_opts_public()->'on', 'couple', coalesce(j->>'client',''), 'role', v->>'role', 'name', v->>'name', 'slot', s,
    'status', case when r.answered_at is not null and r.slot is distinct from s then 'changed' else r.status end,
    'from', r.t_from, 'to', r.t_to, 'note', r.note, 'at', r.answered_at);
end $$;
create or replace function public.couple_vendor_reply(p_key text, p_status text, p_from text, p_to text, p_note text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.couple_vendor; s jsonb;
begin
  if not public.couple_opt('vendor') then return jsonb_build_object('error','off'); end if;
  if p_status not in ('yes','other') then return jsonb_build_object('error','status'); end if;
  select x.* into r from public.couple_vendor x join public.couple_links l on l.code = x.code and l.active where x.key = p_key for update of x;
  if not found then return jsonb_build_object('error','gone'); end if;
  s := public.couple_vendor_slot(r.code, r.vid);
  if s is null then return jsonb_build_object('error','gone'); end if;
  if p_status = 'other' and coalesce(p_from,'') !~ '^\d{2}:\d{2}$' then return jsonb_build_object('error','time'); end if;
  update public.couple_vendor set status = p_status, slot = s, answered_at = now(), note = left(coalesce(p_note,''),400),
    t_from = case when p_status = 'other' then p_from end, t_to = case when p_status = 'other' and p_to ~ '^\d{2}:\d{2}$' then p_to end where key = p_key;
  return public.couple_vendor_open(p_key);
end $$;

-- ---------- approvals: only ever added to, never changed ----------
create or replace function public.couple_agree(p_code text, p_pin text, p_kind text, p_action text, p_version text, p_note text, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare jid text := public.couple_check(p_code, p_pin); st jsonb; need text;
begin
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  if p_kind not in ('terms','album','film') or p_action not in ('yes','change') then return jsonb_build_object('error','kind'); end if;
  if not public.couple_opt(case p_kind when 'terms' then 'terms' else 'approve' end) then return jsonb_build_object('error','off'); end if;
  if trim(coalesce(p_by,'')) = '' then return jsonb_build_object('error','name'); end if;
  if p_kind = 'terms' and (p_action <> 'yes' or coalesce(p_version,'') = '') then return jsonb_build_object('error','version'); end if;
  need := case p_kind when 'album' then 'preview' when 'film' then 'vpreview' end;
  if need is not null then
    select data->'steps' into st from public.docs where path = 'co/ccf/jobs/' || jid;
    if not coalesce(st ? need, false) then return jsonb_build_object('error','early'); end if;
  end if;
  if (select count(*) from public.couple_approval where code = p_code) >= 200 then return jsonb_build_object('error','full'); end if;
  insert into public.couple_approval(code, kind, action, version, note, by_name)
  values (p_code, p_kind, p_action, left(p_version,40), left(coalesce(p_note,''),1500), left(trim(p_by),60));
  return public.couple_more(p_code, p_pin);
end $$;

-- ---------- the studio's side ----------
create or replace function public.couple_desk_ok() returns void language plpgsql stable security definer set search_path = public as $$
begin if auth.uid() is null or public.my_staff() is not null then raise exception 'not allowed'; end if; end $$;
create or replace function public.couple_desk_list()
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.couple_desk_ok();
  return coalesce((select jsonb_agg(x order by x->>'last' desc nulls last) from (
    select jsonb_build_object('code', l.code, 'locked', coalesce(l.locked_until > now(), false), 'no', d.data->'no', 'client', d.data->>'client',
      'date', (select min(e->>'date') from jsonb_array_elements(coalesce(d.data->'events','[]')) e where coalesce(e->>'date','') <> ''),
      'unread', (select count(*) from public.couple_chat c where c.code = l.code and c.side = 'couple' and c.read_at is null),
      'last', (select max(c.at) from public.couple_chat c where c.code = l.code),
      'text', (select case when c.body <> '' then left(c.body,80) else 'File' end from public.couple_chat c where c.code = l.code order by c.id desc limit 1)) x
    from public.couple_links l join public.docs d on d.path = 'co/ccf/jobs/' || l.job_id where l.active) t), '[]'::jsonb);
end $$;
create or replace function public.couple_desk_get(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.couple_desk_ok();
  update public.couple_chat set read_at = now() where code = p_code and side = 'couple' and read_at is null;
  return jsonb_build_object('rows', public.couple_chat_rows(p_code),
    'data', (select coalesce(jsonb_object_agg(section, data),'{}'::jsonb) from public.couple_data where code = p_code),
    'approvals', coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'action',action,'version',version,'note',note,'by',by_name,'at',at) order by id) from public.couple_approval where code = p_code),'[]'::jsonb));
end $$;
create or replace function public.couple_desk_send(p_code text, p_body text, p_file uuid, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t text := left(trim(coalesce(p_body,'')), 4000);
begin
  perform public.couple_desk_ok();
  if not public.couple_opt('chat') then return jsonb_build_object('error','off'); end if;
  if t = '' and p_file is null then return jsonb_build_object('error','empty'); end if;
  if trim(coalesce(p_by,'')) = '' then return jsonb_build_object('error','name'); end if;
  if p_file is not null and not exists (select 1 from public.couple_file where id = p_file and code = p_code) then return jsonb_build_object('error','file'); end if;
  insert into public.couple_chat(code, side, by_name, body, file_id) values (p_code, 'studio', left(p_by,60), t, p_file);
  return jsonb_build_object('ok', true, 'rows', public.couple_chat_rows(p_code));
end $$;
-- Owner only: the switches, the history, and putting a removed or changed item back.
create or replace function public.couple_desk_opts()
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.couple_desk_ok();
  return jsonb_build_object('owner', public._pin_is_owner(), 'data', (select data from public.couple_opts where id = 1), 'use', public.couple_opts_public());
end $$;
create or replace function public.couple_desk_set(p_key text, p_val text, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o jsonb; v jsonb;
begin
  perform public.couple_desk_ok();
  if not public._pin_is_owner() then return jsonb_build_object('error','owner'); end if;
  if p_key in ('chat','voice','vendor','approve','terms','tamil','sinhala') and p_val in ('on','locked','hidden') then v := to_jsonb(p_val);
  elsif (p_key = 'chooseDays' and p_val ~ '^\d{1,3}$' and p_val::int between 1 and 365) or (p_key = 'fileMb' and p_val ~ '^\d{1,3}$' and p_val::int between 5 and 200) then v := to_jsonb(p_val::int);
  else return jsonb_build_object('error','value'); end if;
  select data into o from public.couple_opts where id = 1 for update;
  update public.couple_opts set data = o || jsonb_build_object(p_key, v) where id = 1;
  insert into public.couple_log(section, item, old, new, by_name) values ('settings', p_key, o->p_key, v, left(coalesce(p_by,''),60));
  return public.couple_desk_opts();
end $$;
-- The owner's own terms wording: a list of [heading, text]. Null goes back to the wording in planner-guide.js.
create or replace function public.couple_desk_terms(p_list jsonb, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o jsonb;
begin
  perform public.couple_desk_ok();
  if not public._pin_is_owner() then return jsonb_build_object('error','owner'); end if;
  if jsonb_typeof(p_list) = 'null' then p_list := null; end if;
  if p_list is not null then
    if jsonb_typeof(p_list) <> 'array' or jsonb_array_length(p_list) not between 1 and 40 then return jsonb_build_object('error','value'); end if;
    if exists (select 1 from jsonb_array_elements(p_list) x where case when jsonb_typeof(x) <> 'array' then true else
      jsonb_array_length(x) <> 2 or jsonb_typeof(x->0) <> 'string' or jsonb_typeof(x->1) <> 'string' or trim(x->>0) = '' or trim(x->>1) = '' or length(x->>0) > 120 or length(x->>1) > 1500 end) then
      return jsonb_build_object('error','value'); end if;
  end if;
  select data into o from public.couple_opts where id = 1 for update;
  update public.couple_opts set data = case when p_list is null then o - 'termsText' else o || jsonb_build_object('termsText', p_list) end where id = 1;
  insert into public.couple_log(section, item, old, new, by_name) values ('settings', 'termsText', o->'termsText', p_list, left(coalesce(p_by,''),60));
  return public.couple_desk_opts();
end $$;
create or replace function public.couple_desk_log(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.couple_desk_ok();
  if not public._pin_is_owner() then return jsonb_build_object('error','owner'); end if;
  return coalesce((select jsonb_agg(to_jsonb(t) - 'code' order by t.id desc) from
    (select * from public.couple_log where code is not distinct from p_code order by id desc limit 300) t), '[]'::jsonb);
end $$;
create or replace function public.couple_desk_restore(p_id bigint, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare l public.couple_log; cur jsonb;
begin
  perform public.couple_desk_ok();
  if not public._pin_is_owner() then return jsonb_build_object('error','owner'); end if;
  select * into l from public.couple_log where id = p_id and code is not null and old is not null;
  if not found then return jsonb_build_object('error','gone'); end if;
  select data into cur from public.couple_data where code = l.code and section = l.section for update;
  if l.item is null then cur := l.old;
  elsif exists (select 1 from jsonb_array_elements(cur) x where x->>'id' = l.item) then
    select jsonb_agg(case when x->>'id' = l.item then l.old else x end order by n) into cur from jsonb_array_elements(cur) with ordinality e(x,n);
  else cur := cur || jsonb_build_array(l.old); end if;
  update public.couple_data set data = cur, updated_at = now(), updated_by = left(coalesce(p_by,''),60) where code = l.code and section = l.section;
  return public.couple_desk_log(l.code);
end $$;
create or replace function public.couple_desk_file(p_code text, p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
begin perform public.couple_desk_ok(); return public.couple_file_read(p_code, p_id); end $$;
create or replace function public.couple_desk_file_add(p_code text, p_name text, p_mime text, p_b64 text, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin perform public.couple_desk_ok(); return public.couple_file_store(p_code, 'chat', p_name, p_mime, p_b64, p_by); end $$;

-- ---------- who may call what (Supabase opens new functions to everyone, so close them all first) ----------
do $$ declare f record; begin
  for f in select oid::regprocedure sig, proname from pg_proc where pronamespace = 'public'::regnamespace and proname in
    ('couple_put','couple_vendor_slot','couple_more','couple_file_store','couple_file_add','couple_file_read','couple_file_get','couple_file_del','couple_chat_rows',
     'couple_chat_get','couple_chat_send','couple_vendor_link','couple_vendor_open','couple_vendor_reply','couple_agree','couple_desk_ok','couple_desk_list',
     'couple_opt','couple_num','couple_opts_public','couple_log_save','couple_log_lock','couple_money_lines','couple_shoot_day','couple_desk_opts','couple_desk_set','couple_desk_terms','couple_desk_log','couple_desk_restore',
     'couple_desk_get','couple_desk_send','couple_desk_file','couple_desk_file_add') loop
    execute 'revoke all on function ' || f.sig || ' from public, anon, authenticated';
    if f.proname in ('couple_put','couple_more','couple_file_add','couple_file_get','couple_file_del','couple_chat_get','couple_chat_send','couple_vendor_link','couple_vendor_open','couple_vendor_reply','couple_agree') then
      execute 'grant execute on function ' || f.sig || ' to anon, authenticated';
    elsif f.proname like 'couple_desk_%' and f.proname <> 'couple_desk_ok' then
      execute 'grant execute on function ' || f.sig || ' to authenticated';
    end if;
  end loop; end $$;
notify pgrst, 'reload schema';

-- Shown at the end when everything worked
select 'Planner database is ready' as result, count(*) as planner_functions from pg_proc where pronamespace = 'public'::regnamespace and proname like 'couple\_%';
