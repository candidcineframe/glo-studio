-- Copied from the live database on 25 Dec 2026, read-only (playbook R33: every database change is written down here).
-- These parts were put on the live database between 17 and 24 Dec 2026 by other projects, without a file in this repo:
--   online store and order tracking (glo_public_*, glo_*), wedding date requests (ccf_date_*, ccf_public_busy),
--   counter app access (counter_*), client portal tables (portal_*), project board (board_*), price-list wipe guard.
-- THE LIVE DATABASE ALREADY HAS ALL OF THIS. Do not run it there. It is for rebuilding on an empty project, after setup.sql to
-- setup-staff-apps.sql. Not in this file: the logins digi_reader and digi_chat_writer (made by hand with their own passwords),
-- counter keys, storage buckets (listed at the end) and any data. On the project board policies put the owner's user id in place of the zeros.

create sequence if not exists public.board_log_id_seq;

create table if not exists public.board_items (n integer not null, co text not null, s text not null, pct integer default 0 not null, t text not null, done text default ''::text, next text default ''::text, you text default ''::text, h text default ''::text, updated_at timestamp with time zone default now() not null, constraint board_items_pkey PRIMARY KEY (n), constraint board_items_co_check CHECK ((co = ANY (ARRAY['glo'::text, 'ccf'::text, 'me'::text]))), constraint board_items_pct_check CHECK (((pct >= 0) AND (pct <= 100))), constraint board_items_s_check CHECK ((s = ANY (ARRAY['live'::text, 'build'::text, 'plan'::text, 'idea'::text, 'soon'::text]))));
alter table public.board_items enable row level security;
create table if not exists public.board_log (id bigint default nextval('board_log_id_seq'::regclass) not null, item integer, change text not null, at timestamp with time zone default now() not null, constraint board_log_pkey PRIMARY KEY (id));
alter table public.board_log enable row level security;
create table if not exists public.board_notes (id uuid default gen_random_uuid() not null, item integer, text text not null, status text default 'new'::text not null, reply text, at timestamp with time zone default now() not null, constraint board_notes_pkey PRIMARY KEY (id), constraint board_notes_status_check CHECK ((status = ANY (ARRAY['new'::text, 'done'::text]))));
alter table public.board_notes enable row level security;
create table if not exists public.ccf_date_requests (id uuid default gen_random_uuid() not null, token_hash text not null, day date not null, bride text default ''::text not null, groom text default ''::text not null, phone text not null, venue text default ''::text not null, status text default 'waiting'::text not null, answered_by text, answered_at timestamp with time zone, opened boolean default false not null, seen boolean default false not null, req jsonb, job_id text, created_at timestamp with time zone default now() not null, constraint ccf_date_requests_token_hash_key UNIQUE (token_hash), constraint ccf_date_requests_pkey PRIMARY KEY (id), constraint ccf_date_requests_answered_by_check CHECK ((answered_by = ANY (ARRAY['owner'::text, 'auto'::text]))), constraint ccf_date_requests_status_check CHECK ((status = ANY (ARRAY['waiting'::text, 'free'::text, 'talk'::text, 'taken'::text]))));
alter table public.ccf_date_requests enable row level security;
CREATE INDEX IF NOT EXISTS ccf_date_requests_open ON public.ccf_date_requests USING btree (created_at) WHERE (status = 'waiting'::text);
create table if not exists public.counter_keys (key_hash text not null, label text default ''::text not null, revoked boolean default false not null, created_at timestamp with time zone default now() not null, constraint counter_keys_pkey PRIMARY KEY (key_hash));
alter table public.counter_keys enable row level security;
create table if not exists public.portal_clients (id uuid default gen_random_uuid() not null, name text not null, email text, phone text, notes text, created_at timestamp with time zone default now() not null, constraint portal_clients_pkey PRIMARY KEY (id));
alter table public.portal_clients enable row level security;
create table if not exists public.portal_galleries (id uuid default gen_random_uuid() not null, client_id uuid not null, title text not null, shoot_date date, status text default 'draft'::text not null, cover_path text, created_at timestamp with time zone default now() not null, updated_at timestamp with time zone default now() not null, constraint portal_galleries_pkey PRIMARY KEY (id), constraint portal_galleries_client_id_fkey FOREIGN KEY (client_id) REFERENCES portal_clients(id) ON DELETE CASCADE, constraint portal_galleries_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'delivered'::text, 'archived'::text]))));
alter table public.portal_galleries enable row level security;
CREATE INDEX IF NOT EXISTS portal_galleries_client_id_idx ON public.portal_galleries USING btree (client_id);
create table if not exists public.portal_files (id uuid default gen_random_uuid() not null, gallery_id uuid not null, storage_path text not null, kind text not null, file_name text not null, mime_type text, bytes bigint default 0 not null, width integer, height integer, duration_sec numeric, sort integer default 0 not null, created_at timestamp with time zone default now() not null, constraint portal_files_storage_path_key UNIQUE (storage_path), constraint portal_files_pkey PRIMARY KEY (id), constraint portal_files_gallery_id_fkey FOREIGN KEY (gallery_id) REFERENCES portal_galleries(id) ON DELETE CASCADE, constraint portal_files_kind_check CHECK ((kind = ANY (ARRAY['photo'::text, 'video'::text, 'other'::text]))));
alter table public.portal_files enable row level security;
CREATE INDEX IF NOT EXISTS portal_files_gallery_id_idx ON public.portal_files USING btree (gallery_id);
create table if not exists public.portal_share_links (id uuid default gen_random_uuid() not null, gallery_id uuid not null, token_hash text not null, expires_at timestamp with time zone not null, allow_download boolean default true not null, revoked boolean default false not null, view_count integer default 0 not null, last_viewed_at timestamp with time zone, created_at timestamp with time zone default now() not null, constraint portal_share_links_token_hash_key UNIQUE (token_hash), constraint portal_share_links_pkey PRIMARY KEY (id), constraint portal_share_links_gallery_id_fkey FOREIGN KEY (gallery_id) REFERENCES portal_galleries(id) ON DELETE CASCADE);
alter table public.portal_share_links enable row level security;
CREATE INDEX IF NOT EXISTS portal_share_links_gallery_id_idx ON public.portal_share_links USING btree (gallery_id);

CREATE OR REPLACE FUNCTION public._ccf_date_order(r ccf_date_requests, p_state text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s jsonb; j jsonb; m jsonb; o jsonb := r.req->'quote'; tot numeric; paid numeric; adv numeric;
begin
  if p_state not in ('requested','confirmed','paid','booked') then return null; end if;
  select data into s from public.docs where path = 'co/ccf/cfg/settings';
  if r.job_id is not null then
    select data into j from public.docs where path = 'co/ccf/jobs/' || r.job_id;
    select data into m from public.docs where path = 'co/ccf/money/' || r.job_id;
    tot := coalesce((m->>'total')::numeric,0) - coalesce((m->>'pkgDisc')::numeric,0) - coalesce((m->>'disc')::numeric,0)
         + coalesce((select sum((x->>'amt')::numeric) from jsonb_array_elements(coalesce(m->'extras','[]')) x),0);
    paid := coalesce((select sum((x->>'amt')::numeric) from public._ccf_pays(r.job_id) x),0);
    o := o || jsonb_build_object('out', (select coalesce(jsonb_agg(a), '[]') from jsonb_array_elements_text(coalesce(o->'out','[]')) a
        where not exists (select 1 from jsonb_array_elements(coalesce(m->'extras','[]')) x where lower(x->>'desc') like lower(a) || '%')),
      'no', j->'no', 'at', j->'ts', 'pkg', m->'pkgName', 'extras', coalesce(m->'extras','[]'), 'total', tot, 'paid', paid,
      'rno', (select x->'rno' from public._ccf_pays(r.job_id) x where x ? 'rno' limit 1),
      'studio', jsonb_build_object('name', s->'name', 'legal', s->'legal', 'address', s->'address', 'phone', s->'phone'));
  else tot := (o->>'total')::numeric; end if;
  adv := case when (select coalesce(x->>'group','') = 'photo' or x->>'id' ~* '^po' from jsonb_array_elements(s->'packages') x where x->>'id' = r.req->>'pkg')
    then round(tot * coalesce((s->'advance'->>'pct')::numeric,50) / 100) else least(coalesce((s->'advance'->>'amt')::numeric,50000), tot) end;
  o := o || jsonb_build_object('adv', adv, 'balance', tot - coalesce(nullif(paid,0), adv), 'due', to_char(r.day - coalesce((s->>'balanceDays')::int,14), 'YYYY-MM-DD'));
  if p_state = 'confirmed' then o := o || jsonb_build_object('bank', s->'invoiceBank'); end if;
  if p_state = 'booked' then o := o || jsonb_build_object('code', j->'couple'->'code', 'pin', j->'couple'->'pin'); end if;
  return o;
end $function$
;
revoke all on function _ccf_date_order(ccf_date_requests,text) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public._ccf_date_state(r ccf_date_requests)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case
    when r.job_id is not null then case
      when not exists (select 1 from public.docs where path = 'co/ccf/jobs/' || r.job_id and coalesce(data->>'status','') <> 'cancelled') then 'talk'   -- the job was cancelled
      when exists (select 1 from public._ccf_pays(r.job_id) x where (x->>'amt')::numeric > 0 and not coalesce((x->>'chk')::boolean,false)) then 'booked'
      when exists (select 1 from public._ccf_pays(r.job_id) x where (x->>'amt')::numeric > 0) then 'paid' else 'confirmed' end
    when r.status = 'free' and not r.opened and public._ccf_day_busy(r.day) then 'talk'
    when r.status = 'free' and r.req is not null then 'requested'
    else r.status end $function$
;
revoke all on function _ccf_date_state(ccf_date_requests) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public._ccf_day_busy(p_day date)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.docs, jsonb_array_elements(coalesce(data->'events','[]'::jsonb)) e
    where coll = 'co/ccf/jobs' and coalesce(data->>'status','') <> 'cancelled' and e->>'date' = to_char(p_day,'YYYY-MM-DD')) $function$
;
revoke all on function _ccf_day_busy(date) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public._ccf_offer()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'name',        s->'name',
    'tag',         s->'tag',
    'address',     s->'address',
    'whatsapp',    s->'whatsapp',
    'advance',     s->'advance',
    'balanceDays', s->'balanceDays',
    'extraSheet',  s->'extraSheet',
    'notes',       s->'notes',
    'bank',        s->'invoiceBank',
    'web',         coalesce(s->'web', '{}'::jsonb),
    'packages',    coalesce((
        select jsonb_agg(jsonb_build_object(
                 'id', p->'id', 'name', p->'name', 'price', p->'price',
                 'photo', p->'photo', 'video', p->'video', 'album', p->'album',
                 'sheets', p->'sheets', 'frames', p->'frames',
                 'includes', p->'includes', 'group', p->'group') order by ord)
        from jsonb_array_elements(s->'packages') with ordinality as x(p, ord)
        where coalesce((p->>'web')::boolean, true)
      ), '[]'::jsonb)
  )
  from (select data as s from public.docs where path = 'co/ccf/cfg/settings') t;
$function$
;
revoke all on function _ccf_offer() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public._ccf_only_wedding(p_pkg text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.docs c, jsonb_array_elements(c.data->'packages') x
    where c.path = 'co/ccf/cfg/settings' and x->>'id' = p_pkg and x->>'name' ~* 'gold|platinum'
      and coalesce(x->>'group','') not in ('photo','video') and x->>'id' !~* '^(po|vo)') $function$
;
revoke all on function _ccf_only_wedding(text) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public._ccf_pays(p_job text)
 RETURNS SETOF jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select x from public.docs d, jsonb_array_elements(coalesce(d.data->'pays','[]')) x where d.path = 'co/ccf/money/' || p_job $function$
;
revoke all on function _ccf_pays(text) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public._counter_ok(k text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.counter_keys
                 where key_hash = encode(sha256(convert_to(coalesce(k, ''), 'UTF8')), 'hex')
                   and not revoked);
$function$
;
revoke all on function _counter_ok(text) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.board_touch()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin new.updated_at = now(); return new; end $function$
;
revoke all on function board_touch() from public, anon, authenticated;
grant execute on function board_touch() to public;

CREATE OR REPLACE FUNCTION public.ccf_date_answer(p_id uuid, p_answer text, p_prices jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.ccf_date_requests; busy boolean; res jsonb; jid text; ask jsonb; more jsonb; note text;
begin
  if coalesce(public.pin_who(),'') not like 'owner|%' then raise exception 'not allowed'; end if;
  if p_answer not in ('free','taken','talk','open','seen','confirm') then raise exception 'unknown answer'; end if;
  select * into r from public.ccf_date_requests where id = p_id for update;
  if r.id is null or r.job_id is not null then return jsonb_build_object('ok', false, 'error', 'booked'); end if;
  if p_answer = 'seen' then update public.ccf_date_requests set seen = true where id = p_id; return jsonb_build_object('ok', true); end if;
  perform pg_advisory_xact_lock(hashtext('ccf-day-' || r.day));   -- one day at a time
  busy := public._ccf_day_busy(r.day);
  if p_answer = 'confirm' then
    if public._ccf_date_state(r) = 'talk' then return jsonb_build_object('ok', false, 'error', 'day has a job'); end if;
    if public._ccf_date_state(r) <> 'requested' then return jsonb_build_object('ok', false, 'error', 'no request'); end if;
    if busy and public._ccf_only_wedding(r.req->>'pkg') then return jsonb_build_object('ok', false, 'error', 'only wedding'); end if;
    if exists (select 1 from jsonb_each_text(coalesce(p_prices,'{}')) x where not coalesce(r.req->'quote'->'ask' ? x.key, false) or x.value !~ '^\d{1,8}$')
      then return jsonb_build_object('ok', false, 'error', 'check the prices'); end if;
    if exists (select 1 from jsonb_array_elements_text(coalesce(r.req->'quote'->'ask','[]')) x where not coalesce(p_prices ? x, false)) then return jsonb_build_object('ok', false, 'error', 'price missing'); end if;
    res := public.ccf_public_book(r.req);
    if res ? 'error' then return jsonb_build_object('ok', false, 'error', res->'error'); end if;
    select job_id into jid from public.couple_links where code = res->>'code';
    select coalesce(jsonb_agg(jsonb_build_object('desc', x.key, 'qty', 1, 'rate', x.value::numeric, 'disc', 0, 'amt', x.value::numeric)), '[]') into more from jsonb_each_text(coalesce(p_prices,'{}')) x where x.value::numeric > 0;
    select coalesce(jsonb_agg(x), '[]') into ask from jsonb_array_elements_text(res->'ask') x where p_prices->>x = '0';
    if more <> '[]' then update public.docs set data = jsonb_set(data, '{extras}', coalesce(data->'extras','[]') || more) where path = 'co/ccf/money/' || jid; end if;
    -- the job keeps their whole note (the booking function cuts it at 600 letters) and what is not included
    note := coalesce(r.req->>'note','');
    update public.docs set data = jsonb_set(data, '{notes}', to_jsonb(replace(replace(data->>'notes',
        E'\nPlease quote: ' || coalesce((select string_agg(x, ', ') from jsonb_array_elements_text(res->'ask') x),''),
        case when ask = '[]' then '' else E'\nNot included: ' || (select string_agg(x, ', ') from jsonb_array_elements_text(ask) x) end),
        E'\nTheir note: ' || left(note,600), E'\nTheir note: ' || note))) where path = 'co/ccf/jobs/' || jid;
    delete from public.docs where path = 'co/ccf/ownerq/' || jid;   -- "new booking" reminder: the owner has just confirmed it here
    update public.ccf_date_requests set job_id = jid, req = jsonb_set(req, '{quote}', req->'quote' || jsonb_build_object('ask', '[]'::jsonb, 'out', ask)), answered_by = 'owner', answered_at = now(), seen = true where id = p_id;
    return jsonb_build_object('ok', true, 'no', res->'no', 'total', (res->>'total')::numeric + coalesce((select sum((x->>'amt')::numeric) from jsonb_array_elements(more) x),0));
  end if;
  if p_answer = 'free' and busy then return jsonb_build_object('ok', false, 'error', 'day has a job'); end if;
  if p_answer = 'open' and not busy then return jsonb_build_object('ok', false, 'error', 'day has no job'); end if;
  update public.ccf_date_requests set status = case p_answer when 'open' then 'free' else p_answer end, opened = (p_answer = 'open'),
    answered_by = 'owner', answered_at = now(), seen = true where id = p_id;
  return jsonb_build_object('ok', true);
end $function$
;
revoke all on function ccf_date_answer(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function ccf_date_answer(uuid,text,jsonb) to authenticated;

CREATE OR REPLACE FUNCTION public.ccf_date_ask(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  phone text := left(regexp_replace(coalesce(p->>'phone',''), '[^0-9+]', '', 'g'), 20);
  last9 text := right(regexp_replace(coalesce(p->>'phone',''), '\D', '', 'g'), 9);
  b text := left(trim(coalesce(p->>'bride','')), 60); g text := left(trim(coalesce(p->>'groom','')), 60);
  d date; tok text; today date := (now() at time zone 'Asia/Colombo')::date; t timestamptz;
begin
  if length(p::text) > 5000 then return jsonb_build_object('error','too large'); end if;
  if length(last9) < 9 or b || g = '' then return jsonb_build_object('error','name and phone needed'); end if;
  begin
    if coalesce(p->>'date','') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'date'; end if;
    d := (p->>'date')::date;
  exception when others then return jsonb_build_object('error','date needed'); end;
  if d < today or d > today + 1100 then return jsonb_build_object('error','date needed'); end if;
  if (select count(*) from public.ccf_date_requests r where r.created_at > now() - interval '1 day'
        and right(regexp_replace(r.phone,'\D','','g'),9) = last9) >= 3
     or (select count(*) from public.ccf_date_requests where created_at > now() - interval '1 day') >= 60
    then return jsonb_build_object('error','limit'); end if;
  tok := encode(gen_random_bytes(18), 'hex');
  insert into public.ccf_date_requests(token_hash, day, bride, groom, phone, venue)
    values (encode(digest(tok,'sha256'),'hex'), d, b, g, phone, left(trim(coalesce(p->>'venue','')),120)) returning created_at into t;
  return jsonb_build_object('ok', true, 'token', tok, 'status', 'waiting', 'replyBy', t + interval '1 hour');
end $function$
;
revoke all on function ccf_date_ask(jsonb) from public, anon, authenticated;
grant execute on function ccf_date_ask(jsonb) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.ccf_date_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(public.pin_who(),'') not like 'owner|%' then return '[]'::jsonb; end if;
  perform public.ccf_date_settle();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'date', to_char(q.day,'YYYY-MM-DD'), 'bride', q.bride, 'groom', q.groom,
      'phone', q.phone, 'venue', q.venue, 'status', q.state, 'opened', q.opened, 'seen', q.seen, 'want', case when q.state = 'requested' then q.req->'quote' || jsonb_build_object('note', q.req->'note', 'only', public._ccf_only_wedding(q.req->>'pkg')) end, 'replyBy', q.created_at + interval '1 hour',
      'jobs', (select coalesce(jsonb_agg(jsonb_build_object('no', j.data->'no', 'client', coalesce(nullif(j.data->>'client',''), j.data->>'title'),
                 'pkg', (select x->>'name' from public.docs c, jsonb_array_elements(c.data->'packages') x where c.path = 'co/ccf/cfg/settings' and x->>'id' = j.data->>'pkg'))), '[]'::jsonb)
               from public.docs j where j.coll = 'co/ccf/jobs' and coalesce(j.data->>'status','') <> 'cancelled'
                and exists (select 1 from jsonb_array_elements(coalesce(j.data->'events','[]'::jsonb)) e where e->>'date' = to_char(q.day,'YYYY-MM-DD')))
      ) order by q.created_at), '[]'::jsonb)
    from (select r.*, public._ccf_date_state(r) state from public.ccf_date_requests r
           where r.job_id is null and r.day >= (now() at time zone 'Asia/Colombo')::date) q
   where q.state in ('waiting','talk','requested') or (q.state = 'free' and (q.opened or (q.answered_by = 'auto' and not q.seen))));
end $function$
;
revoke all on function ccf_date_list() from public, anon, authenticated;
grant execute on function ccf_date_list() to authenticated;

CREATE OR REPLACE FUNCTION public.ccf_date_pay(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare r public.ccf_date_requests; j jsonb; amt numeric; tot numeric; n int; now_t text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if length(p::text) > 900000 then return jsonb_build_object('error','too large'); end if;
  select * into r from public.ccf_date_requests where token_hash = encode(digest(coalesce(p->>'dateToken',''),'sha256'),'hex') for update;
  if r.id is null or public._ccf_date_state(r) <> 'confirmed' then return jsonb_build_object('error', case when r.job_id is null then 'not confirmed yet' else 'already sent' end); end if;
  if left(coalesce(p->'slip'->>'data',''),11) <> 'data:image/' then return jsonb_build_object('error','slip needed'); end if;
  tot := (public._ccf_date_order(r,'confirmed')->>'total')::numeric;
  if coalesce(p->>'amount','') !~ '^\d{1,9}(\.\d{1,2})?$' then return jsonb_build_object('error','amount needed'); end if;
  amt := (p->>'amount')::numeric;
  if amt <= 0 or amt > tot then return jsonb_build_object('error','amount needed'); end if;
  perform pg_advisory_xact_lock(hashtext('ccf-receipt-no'));
  select coalesce(max((x->>'rno')::int),0) + 1 into n from public.docs d, jsonb_array_elements(coalesce(d.data->'pays','[]')) x where d.coll = 'co/ccf/money' and x->>'rno' ~ '^\d+$';
  update public.docs set data = jsonb_set(data, '{pays}', coalesce(data->'pays','[]') || jsonb_build_array(jsonb_build_object('ts', now_t, 'amt', amt, 'method', 'Bank transfer',
      'note', 'Advance · sent by the couple from the link', 'by', 'couple', 'rno', n, 'chk', true,
      'proof', jsonb_build_object('data', p->'slip'->>'data', 'name', left(coalesce(p->'slip'->>'name','slip.jpg'),80), 'type', 'image/jpeg')))), updated_at = now()
    where path = 'co/ccf/money/' || r.job_id;
  if not found then return jsonb_build_object('error','please message us'); end if;
  select data into j from public.docs where path = 'co/ccf/jobs/' || r.job_id;
  insert into public.docs(path, coll, data, ts, updated_at) values ('co/ccf/ownerq/' || r.job_id || 'a', 'co/ccf/ownerq', jsonb_build_object(
    'title', '💰 Advance sent from the link: job ' || (j->>'no') || ' · ' || (j->>'client'),
    'detail', 'Rs ' || to_char(amt,'FM999,999,999') || ' by bank transfer, slip attached. Check the bank, then confirm the payment on the job. Their link then says reserved · phone ' || r.phone,
    'kind', 'booking', 'tab', 'ccf', 'sub', 'jobs', 'by', 'couple', 'byName', j->>'client', 'ts', now_t, 'status', 'open'), now_t, now()) on conflict (path) do nothing;
  return jsonb_build_object('ok', true, 'status', 'paid');
end $function$
;
revoke all on function ccf_date_pay(jsonb) from public, anon, authenticated;
grant execute on function ccf_date_pay(jsonb) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.ccf_date_request(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare r public.ccf_date_requests; st text; q jsonb; v jsonb;
begin
  if length(p::text) > 20000 then return jsonb_build_object('error','too large'); end if;
  perform public.ccf_date_settle();
  select * into r from public.ccf_date_requests where token_hash = encode(digest(coalesce(p->>'dateToken',''),'sha256'),'hex') for update;
  if r.id is null then return jsonb_build_object('error','your date is not confirmed yet'); end if;
  st := public._ccf_date_state(r);
  if st = 'talk' then return jsonb_build_object('error','we need to talk to you about this date first'); end if;
  if st not in ('free','requested') then return jsonb_build_object('error', case when r.job_id is null then 'your date is not confirmed yet' else 'already confirmed' end); end if;
  if public._ccf_day_busy(r.day) and public._ccf_only_wedding(p->>'pkg') then return jsonb_build_object('error','gold and platinum are not available for this date'); end if;
  -- the couple and the date are always the ones we answered, and money is never part of a request
  v := (p - 'dateToken' - 'advance' - 'slip') || jsonb_build_object('note', left(coalesce(p->>'note',''),2000), 'phone', r.phone, 'client', concat_ws(' & ', nullif(r.bride,''), nullif(r.groom,'')), 'events', jsonb_build_array(jsonb_build_object('date', to_char(r.day,'YYYY-MM-DD'),
    'name', coalesce(nullif(p->>'type',''),'Wedding'), 'venue', r.venue)));
  -- the booking function checks and prices it, then everything it saved is taken back
  begin
    q := public.ccf_public_book(v);
    raise exception using errcode = 'CCF01';
  exception when sqlstate 'CCF01' then null; end;
  if q ? 'error' then return jsonb_build_object('error', q->'error'); end if;
  update public.ccf_date_requests set seen = false, req = v || jsonb_build_object('at', now(), 'quote',
    jsonb_build_object('pkg', q->'pkg', 'extras', q->'extras', 'ask', q->'ask', 'total', q->'total')) where id = r.id;
  return jsonb_build_object('ok', true, 'status', 'requested');
end $function$
;
revoke all on function ccf_date_request(jsonb) from public, anon, authenticated;
grant execute on function ccf_date_request(jsonb) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.ccf_date_settle()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  update public.ccf_date_requests
     set status = case when public._ccf_day_busy(day) then 'talk' else 'free' end, answered_by = 'auto', answered_at = now()
   where status = 'waiting' and created_at <= now() - interval '1 hour' $function$
;
revoke all on function ccf_date_settle() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.ccf_date_status(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare r public.ccf_date_requests; st text;
begin
  perform public.ccf_date_settle();
  select * into r from public.ccf_date_requests where token_hash = encode(digest(coalesce(p_token,''),'sha256'),'hex');
  if r.id is null then return jsonb_build_object('error','not found'); end if;
  st := public._ccf_date_state(r);
  return jsonb_build_object('status', st, 'sure', coalesce(r.answered_by,'') = 'owner', 'order', public._ccf_date_order(r, st), 'only_wedding', not (r.opened and public._ccf_day_busy(r.day)), 'date', to_char(r.day,'YYYY-MM-DD'), 'bride', r.bride, 'groom', r.groom,
    'phone', r.phone, 'venue', r.venue, 'replyBy', r.created_at + interval '1 hour');
end $function$
;
revoke all on function ccf_date_status(text) from public, anon, authenticated;
grant execute on function ccf_date_status(text) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.ccf_public_busy(p_from date, p_to date)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(d order by d), '[]'::jsonb) from (
    select distinct (e->>'date')::date as d
    from public.docs, jsonb_array_elements(coalesce(data->'events','[]'::jsonb)) e
    where path like 'co/ccf/jobs/%'
      and coalesce(data->>'status','') <> 'cancelled'
      and coalesce(e->>'date','') ~ '^\d{4}-\d{2}-\d{2}$'
  ) x
  where d between p_from and least(p_to, p_from + 400);
$function$
;
revoke all on function ccf_public_busy(date,date) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.counter_orders(k text, days integer DEFAULT 3)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare since text;
begin
  if not public._counter_ok(k) then
    raise exception 'counter key not accepted' using errcode = '42501';
  end if;
  since := to_char((now() at time zone 'utc') - make_interval(days => least(greatest(coalesce(days, 3), 1), 14)),
                   'YYYY-MM-DD"T"HH24:MI:SS');
  return coalesce((
    select jsonb_agg(o order by o->>'ts' desc) from (
      select jsonb_build_object(
               'no',      d.data->>'no',
               'name',    d.data->>'name',
               'phone',   case when coalesce((d.data->>'noWa')::boolean, false) then '' else coalesce(d.data->>'phone', '') end,
               'noWa',    coalesce((d.data->>'noWa')::boolean, false),
               'ts',      d.data->>'ts',
               'status',  d.data->>'status',
               'details', left(coalesce(d.data->>'details', ''), 300),
               'items',   (select coalesce(jsonb_agg(jsonb_build_object('iid', l->>'iid', 'name', l->>'name', 'qty', l->'qty')), '[]'::jsonb)
                           from jsonb_array_elements(d.data->'lines') l where l->>'kind' = 'photo')) o
      from public.docs d
      where d.coll = 'co/gd/orders'
        and coalesce(d.data->>'status', '') <> 'cancelled'
        and d.data->>'ts' >= since
        and exists (select 1 from jsonb_array_elements(d.data->'lines') l where l->>'kind' = 'photo')
      order by (coalesce(d.data->>'status', '') in ('new', 'progress')) desc, d.data->>'ts' desc
      limit 40) s), '[]'::jsonb);
end $function$
;
revoke all on function counter_orders(text,integer) from public, anon, authenticated;
grant execute on function counter_orders(text,integer) to anon;

CREATE OR REPLACE FUNCTION public.counter_staff(k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public._counter_ok(k) then
    raise exception 'counter key not accepted' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', s->>'id', 'name', s->>'name') order by s->>'name')
    from public.docs d, jsonb_array_elements(d.data->'list') s
    where d.path = 'co/gd/cfg/staff' and coalesce((s->>'active')::boolean, true)), '[]'::jsonb);
end $function$
;
revoke all on function counter_staff(text) from public, anon, authenticated;
grant execute on function counter_staff(text) to anon;

CREATE OR REPLACE FUNCTION public.glo_cleanup_key_ok(k text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(length(k) = 64 and k = (select decrypted_secret from vault.decrypted_secrets where name = 'photo_cleanup_key'), false)
$function$
;
revoke all on function glo_cleanup_key_ok(text) from public, anon, authenticated;
grant execute on function glo_cleanup_key_ok(text) to service_role;

CREATE OR REPLACE FUNCTION public.glo_hours(d date)
 RETURNS integer[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when extract(dow from d) = 0 or exists (
      select 1 from public.docs where path = 'co/gd/holidays/' || to_char(d, 'YYYY-MM')
        and data->'days' ? to_char(d, 'YYYY-MM-DD'))
    then array[600, 1080] else array[540, 1140] end;
$function$
;
revoke all on function glo_hours(date) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.glo_next_og()
 RETURNS integer
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(max((data->>'seq')::int), 0) + 1 from docs
   where coll = 'co/gd/orders' and data->>'series' = 'OG-' and data->>'seq' ~ '^\d+$';
$function$
;
revoke all on function glo_next_og() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.glo_order_files(tok text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select jsonb_build_object('no', data->>'no', 'ts', data->>'ts', 'items', data->'web'->'items')
    from docs where coll = 'co/gd/orders' and data->'web'->>'token' = tok and tok ~ '^[a-z0-9]{24}$' limit 1), '{}'::jsonb);
$function$
;
revoke all on function glo_order_files(text) from public, anon, authenticated;
grant execute on function glo_order_files(text) to service_role;

CREATE OR REPLACE FUNCTION public.glo_photos_due()
 RETURNS TABLE(name text, order_no text, reason text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with o as (
    select data->'web'->>'token' tok, data->>'no' no, data->>'status' st,
           coalesce(data->'web'->>'wipe', 'week') wipe,
           jsonb_array_length(coalesce(data->'pays', '[]')) pays,
           (data->>'ts')::timestamptz placed,
           (select max((e->>'ts')::timestamptz) from jsonb_array_elements(coalesce(data->'log', '[]')) e
             where e->>'s' = data->>'status') since
      from docs where coll = 'co/gd/orders' and data->'web'->>'token' is not null
  )
  select f.name, o.no,
         case when o.tok is null then 'no order' when o.st = 'delivered' then 'received' when o.st = 'cancelled' then 'cancelled' else 'never paid' end
    from storage.objects f left join o on o.tok = split_part(f.name, '/', 2)
   where f.bucket_id = 'web-orders' and f.name like 't/%' and (
         (o.st = 'delivered' and o.since < now() - case when o.wipe = 'now' then interval '0' else interval '7 days' end)
      or (o.st = 'cancelled' and o.since < now() - interval '7 days')
      or (o.st = 'new' and o.pays = 0 and o.placed < now() - interval '14 days')
      or (o.tok is null and f.created_at < now() - interval '14 days'))
$function$
;
revoke all on function glo_photos_due() from public, anon, authenticated;
grant execute on function glo_photos_due() to service_role;

CREATE OR REPLACE FUNCTION public.glo_public_book(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  phone text := regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g');
  cname text := left(trim(coalesce(p->>'name', '')), 80);
  sess text := p->>'sess'; len int := case when coalesce(p->>'len', '') ~ '^[0-9]{1,3}$' then (p->>'len')::int end; day date;
  o1 text := left(coalesce(p->>'o1', ''), 40); o2 text := left(coalesce(p->>'o2', ''), 40); visa text := left(trim(coalesce(p->>'visa', '')), 60);
  allowed int[]; busy boolean; mins int; hrs int[]; at timestamp; recent int;
  today date := (now() at time zone 'Asia/Colombo')::date; nowc timestamp := now() at time zone 'Asia/Colombo';
  now_t text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  seq int; no text; id text; st jsonb; clash int; due timestamptz;
begin
  if cname = '' then return jsonb_build_object('error', 'Please type your name.'); end if;
  if length(regexp_replace(phone, '\D', '', 'g')) < 9 then return jsonb_build_object('error', 'Please type your phone number.'); end if;
  allowed := case sess when 'Convocation' then array[15,30,45] when 'Family' then array[30,60,90]
    when 'Studio portrait' then array[10,15,30] when 'Baby & newborn' then array[30,60] when 'Passport & visa' then array[5,10] when 'Studio sitting' then array[15] else null end;
  if allowed is null then return jsonb_build_object('error', 'Please choose a sitting.'); end if;
  if len is null then len := allowed[1]; end if;
  if not (len = any(allowed)) then return jsonb_build_object('error', 'Please choose how long the sitting is.'); end if;
  begin day := (p->>'day')::date; exception when others then day := null; end;
  if day is null or day < today or day > today + 4 then return jsonb_build_object('error', 'Please choose a day in the next 4 days.'); end if;
  if coalesce(p->>'time', '') !~ '^\d{1,2}:\d{2}$' then return jsonb_build_object('error', 'Please choose a time.'); end if;
  mins := split_part(p->>'time', ':', 1)::int * 60 + split_part(p->>'time', ':', 2)::int;
  hrs := public.glo_hours(day);
  if mins < hrs[1] or mins + len > hrs[2] or mins % 5 <> 0 then return jsonb_build_object('error', 'That time is outside our opening hours.'); end if;
  at := day::timestamp + make_interval(mins => mins);
  -- busy time (extra charge): Sundays and holidays all day, other days from 4 pm. Placeholder until GLO sets it.
  busy := hrs[1] = 600 or mins >= 960;
  if at < nowc + interval '30 minutes' then return jsonb_build_object('error', 'That time has passed. Please pick a later one.'); end if;
  select count(*) into recent from docs where coll = 'co/gd/orders' and data->>'series' = 'OG-'
     and right(regexp_replace(data->>'phone', '\D', '', 'g'), 9) = right(regexp_replace(phone, '\D', '', 'g'), 9)
     and updated_at > now() - interval '1 day';
  if recent >= 8 then return jsonb_build_object('error', 'Many bookings from this number today. Please message us on WhatsApp.'); end if;

  perform pg_advisory_xact_lock(hashtext('glo-og-seq'));
  select count(*) into clash from docs where coll = 'co/gd/orders' and data->>'series' = 'OG-' and data->'web'->>'kind' = 'booking'
     and coalesce(data->>'status', '') <> 'cancelled'
     and (data->'web'->>'at')::timestamp < at + make_interval(mins => len)
     and (data->'web'->>'at')::timestamp + make_interval(mins => (data->'web'->>'len')::int) > at;
  if clash > 0 then return jsonb_build_object('error', 'Sorry, that time was just taken. Please pick another.'); end if;

  select data into st from docs where path = 'co/gd/cfg/settings';
  seq := public.glo_next_og();
  no := 'OG-' || lpad(seq::text, 4, '0');
  id := 'w' || to_char(now(), 'YYMMDDHH24MISS') || substr(md5(random()::text), 1, 5);
  due := at at time zone 'Asia/Colombo';
  insert into docs(path, coll, data, ts, updated_at) values ('co/gd/orders/' || id, 'co/gd/orders', jsonb_build_object(
    'by', 'web', 'no', no, 'ts', now_t, 'series', 'OG-', 'seq', seq,
    'due', to_char(due at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'due0', to_char(due at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'log', jsonb_build_array(jsonb_build_object('s', 'new', 'by', 'customer', 'ts', now_t, 'note', 'Sitting booked online')),
    'pts', null, 'vch', null, 'late', null, 'lang', 'en', 'delays', '[]'::jsonb, 'walkin', false, 'noWa', false,
    'name', cname, 'phone', phone, 'email', left(coalesce(p->>'email', ''), 120),
    'lines', jsonb_build_array(jsonb_build_object('iid', null, 'qty', 1, 'use', '[]'::jsonb, 'cost', null, 'free', false, 'kind', 'sitting',
       'name', sess || ' sitting · ' || coalesce(nullif(o1, ''), len || ' min') || case when o2 <> '' then ' · ' || o2 else '' end || case when busy then ' · busy time' else '' end || ' · booked online', 'price', 0, 'listPrice', 0)),
    'sub', 0, 'disc', null, 'total', 0, 'pays', '[]'::jsonb, 'status', 'new', 'assignee', coalesce(st->'counterOrder'->>0, ''), 'frame', null,
    'details', left('📅 SITTING BOOKED ONLINE · PAYMENT PENDING: ' || sess || ' (' || coalesce(nullif(o1, ''), len || ' min') || case when o2 <> '' then ', ' || o2 else '' end || ', ' || len || ' min)'
      || case when visa <> '' then ' · visa for ' || visa else '' end
      || ' on ' || to_char(at, 'Dy DD Mon') || ' at ' || to_char(at, 'HH12:MI AM') || case when busy then ' · BUSY TIME (extra charge)' else '' end
      || '. Send bank details on WhatsApp; confirm once the advance is paid.' || case when coalesce(p->>'note', '') <> '' then ' Note: ' || left(p->>'note', 400) else '' end, 1000),
    'web', jsonb_build_object('src', 'online', 'kind', 'booking', 'sess', sess, 'len', len, 'o1', o1, 'o2', o2, 'visa', visa, 'busy', busy, 'pay', 'pending', 'at', to_char(at, 'YYYY-MM-DD"T"HH24:MI'))
  ), now_t, now());
  return jsonb_build_object('ok', true, 'no', no, 'at', to_char(at, 'YYYY-MM-DD"T"HH24:MI'), 'label', to_char(at, 'Dy DD Mon, HH12:MI AM'), 'busy', busy);
end $function$
;
revoke all on function glo_public_book(jsonb) from public, anon, authenticated;
grant execute on function glo_public_book(jsonb) to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.glo_public_info()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare it jsonb; st jsonb; today date := (now() at time zone 'Asia/Colombo')::date;
  glass jsonb := '{}'; duro jsonb := '{}'; prints jsonb := '{}'; bulk numeric; dbl numeric; x jsonb; m text[];
  hol jsonb := '{}'; taken jsonb;
begin
  select data->'list' into it from docs where path = 'co/gd/cfg/items';
  select data into st from docs where path = 'co/gd/cfg/settings';
  for x in select * from jsonb_array_elements(coalesce(it, '[]')) loop
    m := regexp_match(x->>'name', '^(Glass|Duro) frame (\d+×\d+)$');
    if m is not null then
      if m[1] = 'Glass' then glass := glass || jsonb_build_object(m[2], (x->>'price')::numeric);
      else duro := duro || jsonb_build_object(m[2], (x->>'price')::numeric); end if;
      continue;
    end if;
    m := regexp_match(x->>'name', '^Print (\d+×\d+)( \(1–50 copies\))?$');
    if m is not null then prints := prints || jsonb_build_object(m[1], (x->>'price')::numeric); continue; end if;
    if x->>'name' = 'Print 4×6 (51+ copies)' then bulk := (x->>'price')::numeric; end if;
    if x->>'name' ilike '%double side frame%' then dbl := (x->>'price')::numeric; end if;
  end loop;
  select coalesce(jsonb_object_agg(k, v), '{}') into hol from docs, jsonb_each(data->'days') as e(k, v)
   where path in ('co/gd/holidays/' || to_char(today, 'YYYY-MM'),
                  'co/gd/holidays/' || to_char(today + 31, 'YYYY-MM'),
                  'co/gd/holidays/' || to_char(today + 62, 'YYYY-MM'));
  select coalesce(jsonb_agg(jsonb_build_object('at', data->'web'->>'at', 'len', (data->'web'->>'len')::int)), '[]') into taken
    from docs where coll = 'co/gd/orders' and data->>'series' = 'OG-' and data->'web'->>'kind' = 'booking'
     and coalesce(data->>'status', '') <> 'cancelled' and data->'web'->>'at' >= to_char(today, 'YYYY-MM-DD');
  return jsonb_build_object('glass', glass, 'duro', duro, 'prints', prints, 'bulk46', bulk, 'double', dbl,
    'holidays', hol, 'taken', taken, 'today', today,
    'phones', st->'phones', 'whatsapp', st->'whatsapp', 'address', st->'address',
    'policies', jsonb_build_object('frame', st->'policies'->'frame', 'photo', st->'policies'->'photo', 'refund', st->'policies'->'refund'));
end $function$
;
revoke all on function glo_public_info() from public, anon, authenticated;
grant execute on function glo_public_info() to public, anon, authenticated;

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
      lead := greatest(lead, case when x->>'kind' = 'Duro' then 1 else 2 end);
      firstk := coalesce(firstk, case when x->>'kind' = 'Duro' then 'Duro' else 'Glass' end);
      orient := coalesce(orient, case when coalesce((x->>'land')::boolean, false) then 'Landscape' else 'Portrait' end);
      if x->>'kind' <> 'Duro' and coalesce(x->>'border', '') ~ '^[A-Za-z0-9-]{1,12}$' then borders := borders || (x->>'border'); end if;
      det := det || ('🖼 ' || nm || case when x->>'kind' <> 'Duro' then ' · border ' || coalesce(x->>'border', '?') else '' end
        || ' · ' || left(coalesce(x->>'mat', 'Thin'), 10) || ' white border'
        || case when coalesce((x->>'land')::boolean, false) then ' · landscape' else ' · portrait' end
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
revoke all on function glo_public_order(jsonb) from public, anon, authenticated;
grant execute on function glo_public_order(jsonb) to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.glo_public_track(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  no_in text := upper(regexp_replace(trim(coalesce(p->>'no', '')), '\s+', '', 'g'));
  ph text := right(regexp_replace(coalesce(p->>'phone', ''), '\D', '', 'g'), 9);
  d jsonb; st text; kind text; paid numeric := 0; total numeric; bal numeric; getk text;
  steps jsonb; cur int; title text; line text; whenl text; due timestamptz; items jsonb;
begin
  if no_in !~ '^[A-Z]{1,4}-?[0-9]{1,6}$' then return jsonb_build_object('error', 'Please type your order number, for example OG-0004.'); end if;
  if no_in ~ '^[A-Z]+[0-9]' then no_in := regexp_replace(no_in, '^([A-Z]+)([0-9]+)$', '\1-\2'); end if;
  if length(ph) < 9 then return jsonb_build_object('error', 'Please type the phone number you ordered with.'); end if;
  select data into d from docs
   where coll = 'co/gd/orders'
     and (upper(data->>'no') = no_in or upper(data->>'no') = split_part(no_in, '-', 1) || '-' || lpad(split_part(no_in, '-', 2), 4, '0'))
     and length(regexp_replace(coalesce(data->>'phone', ''), '\D', '', 'g')) >= 9
     and right(regexp_replace(coalesce(data->>'phone', ''), '\D', '', 'g'), 9) = ph
   order by updated_at desc limit 1;
  if d is null then return jsonb_build_object('error', 'We could not find that order with that phone number. Please check both, or WhatsApp us on 077 696 0118.'); end if;

  st := coalesce(d->>'status', 'new');
  kind := coalesce(d->'web'->>'kind', 'order');
  select coalesce(sum((e->>'amt')::numeric), 0) into paid from jsonb_array_elements(coalesce(d->'pays', '[]')) e;
  total := coalesce((d->>'total')::numeric, 0);
  bal := greatest(total - paid, 0);
  getk := case when coalesce(d->'web'->>'get', '') = 'Deliver to me' then 'deliver' else 'collect' end;
  begin due := (d->>'due')::timestamptz; exception when others then due := null; end;
  select coalesce(jsonb_agg(e->>'name'), '[]') into items from jsonb_array_elements(coalesce(d->'lines', '[]')) e;

  if kind = 'booking' then
    steps := '["Booked","Advance paid","Sitting done","Photos collected"]';
    cur := case st when 'delivered' then 3 when 'ready' then 2 else case when paid > 0 then 1 else 0 end end;
  else
    steps := case when getk = 'deliver' then '["Order received","Payment confirmed","Being made","Ready for delivery","Delivered"]'
                  else '["Order received","Payment confirmed","Being made","Ready to collect","Collected"]' end;
    cur := case st when 'delivered' then 4 when 'ready' then 3 when 'new' then case when paid > 0 or d->'web' is null then 2 else 0 end else 2 end;
  end if;

  whenl := case when due is null then '' else to_char(due at time zone 'Asia/Colombo', 'FMDay FMDD FMMonth') end;
  if st = 'cancelled' then
    title := 'This order was cancelled'; line := 'If you did not expect this, please WhatsApp us on 077 696 0118.';
  elsif kind = 'booking' then
    title := case cur when 0 then 'Booked · waiting for the advance' when 1 then 'Your sitting is confirmed' when 2 then 'Sitting done' else 'All done. Thank you!' end;
    line := case cur when 0 then 'We send the bank details on WhatsApp. Your time is confirmed once the advance is paid.'
                     when 1 then 'See you on ' || coalesce(to_char(due at time zone 'Asia/Colombo', 'FMDay FMDD FMMonth "at" FMHH12:MI AM'), 'the booked day') || '. Please come 5 minutes early.'
                     when 2 then 'We are getting your photos ready.'
                     else 'Thank you for coming to GLO.' end;
  else
    title := case cur when 0 then 'Order received · waiting for payment'
                      when 2 then case when paid > 0 and d->'web' is not null then 'Payment received · being made' else 'Being made' end
                      when 3 then case when getk = 'deliver' then 'Ready · on its way soon' else 'Ready to collect' end
                      else case when getk = 'deliver' then 'Delivered. Thank you!' else 'Collected. Thank you!' end end;
    line := case cur when 0 then 'We send the bank details on WhatsApp. We start as soon as your bank transfer shows.'
                     when 2 then case when getk = 'deliver' then 'Planned delivery: ' else 'Planned collection: ' end || whenl || '.'
                     when 3 then case when getk = 'deliver' then 'We will WhatsApp you before the rider leaves.'
                                      else 'Come to GLO, 118A Galle Road, Wellawatte (ground floor). Open Mon–Sat 9 am–7 pm, Sundays and holidays 10 am–6 pm.' end
                     else 'Thank you for choosing GLO.' end;
  end if;

  return jsonb_build_object('ok', true, 'no', d->>'no', 'kind', kind, 'status', st, 'cancelled', st = 'cancelled',
    'steps', steps, 'cur', cur, 'title', title, 'line', line, 'get', getk, 'when', whenl,
    'total', total, 'paid', paid, 'balance', bal, 'quotes', coalesce((d->'web'->>'quotes')::int, 0),
    'items', items, 'placed', to_char((d->>'ts')::timestamptz at time zone 'Asia/Colombo', 'FMDD FMMon YYYY'),
    'name', split_part(coalesce(d->>'name', ''), ' ', 1));
end $function$
;
revoke all on function glo_public_track(jsonb) from public, anon, authenticated;
grant execute on function glo_public_track(jsonb) to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.items_wipe_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_who text := coalesce(auth.jwt() ->> 'email', current_user);
  r_lost int; i_lost int;
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') then return new; end if;
  if new.data is not distinct from old.data then return new; end if;
  select count(*) into r_lost from jsonb_array_elements(coalesce(old.data->'list','[]')) o
   where jsonb_array_length(coalesce(o->'recipe','[]')) > 0
     and not exists (select 1 from jsonb_array_elements(coalesce(new.data->'list','[]')) n
                      where n->>'id' = o->>'id' and jsonb_array_length(coalesce(n->'recipe','[]')) > 0);
  select count(*) into i_lost from jsonb_array_elements(coalesce(old.data->'list','[]')) o
   where not exists (select 1 from jsonb_array_elements(coalesce(new.data->'list','[]')) n where n->>'id' = o->>'id');
  if r_lost > 3 or i_lost > 3 then
    begin
      insert into activity_log(ts, co, who, device, action, detail)
      values (now(), split_part(new.path, '/', 2), v_who, 'server', 'blocked price list overwrite',
              new.path || ' · a save that would remove stock use from ' || r_lost || ' items and remove ' || i_lost ||
              ' items (old copy on a device) was ignored; the price list was kept as it was. Reload GLO Studio on that device.');
    exception when others then null;
    end;
    new.data := old.data; new.updated_at := old.updated_at;
  end if;
  return new;
end $function$
;
revoke all on function items_wipe_guard() from public, anon, authenticated;

drop policy if exists board_items_owner on public.board_items;
create policy board_items_owner on public.board_items for ALL to authenticated using ((auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid)) with check ((auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid));
drop policy if exists digi_reader_select on public.board_items;
create policy digi_reader_select on public.board_items for SELECT to digi_reader using (true);
drop policy if exists board_log_owner on public.board_log;
create policy board_log_owner on public.board_log for SELECT to authenticated using ((auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid));
drop policy if exists digi_reader_select on public.board_log;
create policy digi_reader_select on public.board_log for SELECT to digi_reader using (true);
drop policy if exists board_notes_owner on public.board_notes;
create policy board_notes_owner on public.board_notes for ALL to authenticated using ((auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid)) with check ((auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid));
drop policy if exists digi_reader_select on public.board_notes;
create policy digi_reader_select on public.board_notes for SELECT to digi_reader using (true);
drop policy if exists digi_chat_writer_insert on public.docs;
create policy digi_chat_writer_insert on public.docs for INSERT to digi_chat_writer with check (((coll = 'co/ccf/chat'::text) AND (path ~~ 'co/ccf/chat/%~digi%'::text) AND ((data ->> 'from'::text) = 'vasanth'::text) AND ((data ->> 'via'::text) = 'digi'::text) AND (((data ->> 'ch'::text) ~~ 'dm~%'::text) OR ((data ->> 'ch'::text) = ANY (ARRAY['all~gd'::text, 'all~ccf'::text]))) AND ((length(COALESCE((data ->> 'text'::text), ''::text)) >= 1) AND (length(COALESCE((data ->> 'text'::text), ''::text)) <= 1500))));
drop policy if exists digi_reader_select on public.docs;
create policy digi_reader_select on public.docs for SELECT to digi_reader using (true);
drop policy if exists "studio manages portal_clients" on public.portal_clients;
create policy "studio manages portal_clients" on public.portal_clients for ALL to authenticated using ((( SELECT my_staff() AS my_staff) IS NULL)) with check ((( SELECT my_staff() AS my_staff) IS NULL));
drop policy if exists "studio manages portal_files" on public.portal_files;
create policy "studio manages portal_files" on public.portal_files for ALL to authenticated using ((( SELECT my_staff() AS my_staff) IS NULL)) with check ((( SELECT my_staff() AS my_staff) IS NULL));
drop policy if exists "studio manages portal_galleries" on public.portal_galleries;
create policy "studio manages portal_galleries" on public.portal_galleries for ALL to authenticated using ((( SELECT my_staff() AS my_staff) IS NULL)) with check ((( SELECT my_staff() AS my_staff) IS NULL));
drop policy if exists "studio manages portal_share_links" on public.portal_share_links;
create policy "studio manages portal_share_links" on public.portal_share_links for ALL to authenticated using ((( SELECT my_staff() AS my_staff) IS NULL)) with check ((( SELECT my_staff() AS my_staff) IS NULL));
drop policy if exists "studio deletes client-deliverables" on storage.objects;
create policy "studio deletes client-deliverables" on storage.objects for DELETE to authenticated using (((bucket_id = 'client-deliverables'::text) AND (( SELECT my_staff() AS my_staff) IS NULL)));
drop policy if exists "studio reads client-deliverables" on storage.objects;
create policy "studio reads client-deliverables" on storage.objects for SELECT to authenticated using (((bucket_id = 'client-deliverables'::text) AND (( SELECT my_staff() AS my_staff) IS NULL)));
drop policy if exists "studio updates client-deliverables" on storage.objects;
create policy "studio updates client-deliverables" on storage.objects for UPDATE to authenticated using (((bucket_id = 'client-deliverables'::text) AND (( SELECT my_staff() AS my_staff) IS NULL)));
drop policy if exists "studio uploads client-deliverables" on storage.objects;
create policy "studio uploads client-deliverables" on storage.objects for INSERT to authenticated with check (((bucket_id = 'client-deliverables'::text) AND (( SELECT my_staff() AS my_staff) IS NULL)));
drop policy if exists "web order uploads" on storage.objects;
create policy "web order uploads" on storage.objects for INSERT to anon, authenticated with check (((bucket_id = 'web-orders'::text) AND (name ~ '^t/[a-z0-9]{24}/[A-Za-z0-9._-]{1,120}$'::text)));

drop trigger if exists docs_items_wipe_guard on docs;
CREATE TRIGGER docs_items_wipe_guard BEFORE UPDATE ON public.docs FOR EACH ROW WHEN ((new.path ~ '^co/[^/]+/cfg/items$'::text)) EXECUTE FUNCTION items_wipe_guard();
drop trigger if exists board_items_touch on board_items;
CREATE TRIGGER board_items_touch BEFORE UPDATE ON public.board_items FOR EACH ROW EXECUTE FUNCTION board_touch();

-- grants: board_items: authenticated=DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE; digi_reader=SELECT; service_role=REFERENCES,TRIGGER,TRUNCATE
-- grants: board_log: authenticated=REFERENCES,SELECT,TRIGGER,TRUNCATE; digi_reader=SELECT; service_role=REFERENCES,TRIGGER,TRUNCATE
-- grants: board_notes: authenticated=DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE; digi_reader=SELECT; service_role=REFERENCES,TRIGGER,TRUNCATE
-- grants: ccf_date_requests: service_role=REFERENCES,TRIGGER,TRUNCATE
-- grants: counter_keys: service_role=REFERENCES,TRIGGER,TRUNCATE
-- grants: portal_clients: anon=REFERENCES,TRIGGER,TRUNCATE; authenticated=REFERENCES,TRIGGER,TRUNCATE; service_role=REFERENCES,TRIGGER,TRUNCATE
-- grants: portal_galleries: anon=REFERENCES,TRIGGER,TRUNCATE; authenticated=REFERENCES,TRIGGER,TRUNCATE; service_role=REFERENCES,TRIGGER,TRUNCATE
-- grants: portal_files: anon=REFERENCES,TRIGGER,TRUNCATE; authenticated=REFERENCES,TRIGGER,TRUNCATE; service_role=REFERENCES,TRIGGER,TRUNCATE
-- grants: portal_share_links: anon=REFERENCES,TRIGGER,TRUNCATE; authenticated=REFERENCES,TRIGGER,TRUNCATE; service_role=REFERENCES,TRIGGER,TRUNCATE

-- buckets: files public=false limit=none types=any; gallery public=true limit=none types=any; client-deliverables public=false limit=none types=any; web-orders public=false limit=52428800 types=image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,image/tiff; glo-album public=true limit=8000000 types=image/jpeg

