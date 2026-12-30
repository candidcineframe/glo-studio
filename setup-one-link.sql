-- Candid Cine Frame: one link from the first question to the wedding (30 Dec 2026). Safe to run again.
-- Run after setup-couple.sql, setup-planner.sql, setup-date-check.sql and setup-plan-visits.sql.
-- Owner: "straight away it can change into the next version ... it will automatically unlock". Then, 30 Dec 2026, 5:11 PM: "once we get the money,
-- we will create the pin and send it ... that means that we are acknowledged that the payment is collected and everything is recorded".
--   * One link from the first question to delivery. When the advance is accepted, GLO Books shows a ready message with the PIN, and the same link asks for it.
--   * Couples who already have a link and PIN: nothing changes for them.
--   * couple_pin_set     the couple changes the PIN (only its hash is kept), or takes it away
--   * couple_make        a new PIN from the studio, also when theirs is forgotten
--   * The booking page never shows a PIN any more, only the way into the planner.
-- "the person who getting the first one will be the admin, that person can add another admin or just a viewer or the supplier":
--   * couple_share        a separate link for each other person, made by the couple. The first link is never passed on.
--     admin = changes things like the couple; view = looks, no payments, chat or answers; driver = own trips, maps and numbers;
--     a vendor's own link stays in couple_vendor. Every limit is checked here, not only hidden on the page.
--   * couple_as           the one door for admin and view links: it lets through only what that link allows.
-- "if they're not booking, then we have to cancel it and move on":
--   * ccf_link_cancel     owner only: quotation, date request, price page link and an unpaid held day together, and back again.
-- Undo: see the end of this file.

alter table public.couple_links add column if not exists open boolean not null default false;
create table if not exists public.couple_share (
  key text primary key,
  code text not null references public.couple_links(code) on delete cascade,
  kind text not null check (kind in ('admin','view','driver')),
  name text not null,              -- the person; for a driver the name typed on the trips decides which trips they see
  contact text,                    -- id of the family member they may call
  made_by text, made_at timestamptz not null default now(), seen_at timestamptz, removed_at timestamptz);
create index if not exists couple_share_code on public.couple_share(code);
alter table public.couple_share enable row level security;
revoke all on public.couple_share from public, anon, authenticated;
alter table public.couple_vendor add column if not exists contact text;

-- Same answers as before, plus '!needpin': locked, and no PIN was typed yet (this never counts as a wrong try).
create or replace function public.couple_check(p_code text, p_pin text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare l public.couple_links;
begin
  select * into l from public.couple_links where code = p_code and active;
  if not found then return '!notfound'; end if;
  if l.open then return l.job_id; end if;
  -- couple_as has already looked up a link the couple made for someone (their own lock does not stop that person)
  if exists (select 1 from public.couple_share s where s.key = current_setting('ccf.share', true) and s.code = p_code and s.kind in ('admin','view') and s.removed_at is null) then return l.job_id; end if;
  if coalesce(p_pin,'') = '' then return '!needpin'; end if;
  if l.locked_until is not null and l.locked_until > now() then return '!locked'; end if;
  if l.pin_hash <> crypt(p_pin, l.pin_hash) then
    if l.fails + 1 >= 5 then
      update public.couple_links set fails = 0, locked_until = now() + interval '15 minutes' where code = p_code;
      return '!locked';
    end if;
    update public.couple_links set fails = fails + 1 where code = p_code;
    return '!wrongpin';
  end if;
  if l.fails > 0 then update public.couple_links set fails = 0 where code = p_code; end if;
  return l.job_id;
end $$;
revoke all on function public.couple_check(text,text) from public, anon, authenticated;

-- What the job in GLO Books says about the lock. updated_at moves, so an open screen with an older copy cannot undo it.
create or replace function public._couple_job_note(p_job text, p_note jsonb)
returns void language sql security definer set search_path = public as $$
  update public.docs set data = jsonb_set(data, '{couple}', ((data->'couple') - 'pin' - 'own' - 'open') || p_note), updated_at = clock_timestamp()
   where path = 'co/ccf/jobs/' || p_job and data ? 'couple' $$;
revoke all on function public._couple_job_note(text,jsonb) from public, anon, authenticated;

-- The couple's own choice. p_new: 6 digits = lock with this PIN, '' = open without a PIN.
create or replace function public.couple_pin_set(p_code text, p_pin text, p_new text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare jid text := public.couple_check(p_code, p_pin);
begin
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  if coalesce(p_new,'') = '' then
    update public.couple_links set open = true, fails = 0, locked_until = null where code = p_code;
    perform public._couple_job_note(jid, '{"open":true}');
    return jsonb_build_object('ok', true, 'open', true);
  end if;
  if p_new !~ '^[0-9]{6}$' then return jsonb_build_object('error', 'pinshort'); end if;
  if p_new ~ '^(\d)\1{5}$' or p_new in ('123456','654321','012345','123123') then return jsonb_build_object('error', 'pineasy'); end if;
  update public.couple_links set open = false, pin_hash = crypt(p_new, gen_salt('bf')), fails = 0, locked_until = null where code = p_code;
  perform public._couple_job_note(jid, '{"own":true}');
  return jsonb_build_object('ok', true, 'open', false);
end $$;
revoke all on function public.couple_pin_set(text,text,text) from public;
grant execute on function public.couple_pin_set(text,text,text) to anon, authenticated;

-- The studio makes a link with a PIN, or a new PIN for a link that exists (also one the couple had opened).
create or replace function public.couple_make(p_job text, p_pin text, p_code text, p_by text)
returns text language plpgsql security definer set search_path = public, extensions as $$
begin
  if auth.uid() is null or public.my_staff() is not null then raise exception 'not allowed'; end if;
  if p_pin !~ '^[0-9]{6}$' or length(p_code) < 10 then raise exception 'bad pin or code'; end if;
  update public.couple_links set active = false where job_id = p_job and code <> p_code;
  insert into public.couple_links(code, job_id, pin_hash, created_by, open)
  values (p_code, p_job, crypt(p_pin, gen_salt('bf')), p_by, false)
  on conflict (code) do update set pin_hash = excluded.pin_hash, active = true, open = false, fails = 0, locked_until = null;
  return p_code;
end $$;
revoke all on function public.couple_make(text,text,text,text) from public;
grant execute on function public.couple_make(text,text,text,text) to authenticated;

-- A booking the owner confirmed from the couple's date link: a fresh code and PIN from the strong random source. sent = '' tells GLO Books that the
-- PIN message has not gone out yet: it shows it only once the advance is accepted. k = the link the customer already has from us, if they came by one.
create or replace function public._ccf_link_open()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare c text; p text;
begin
  if new.job_id is null or old.job_id is not distinct from new.job_id then return new; end if;
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + get_byte(b, i) % 31, 1), '') into c
    from (select gen_random_bytes(16) b offset 0) x, generate_series(0,15) i;
  loop
    p := lpad((('x'||encode(gen_random_bytes(4),'hex'))::bit(32)::bigint % 1000000)::text, 6, '0');
    exit when p !~ '^(\d)\1{5}$' and p not in ('123456','654321','012345','123123');
  end loop;
  if exists (select 1 from public.couple_links l where l.job_id = new.job_id and l.active and not exists (select 1 from public.couple_data d where d.code = l.code)) then
    update public.couple_links set code = c, open = false, pin_hash = crypt(p, gen_salt('bf')) where job_id = new.job_id and active;
    perform public._couple_job_note(new.job_id, jsonb_strip_nulls(jsonb_build_object('code', c, 'pin', p, 'sent', '', 'k', new.k)));
  end if;
  return new;
end $$;
revoke all on function public._ccf_link_open() from public, anon, authenticated;
drop trigger if exists ccf_link_open on public.ccf_date_requests;
create trigger ccf_link_open after update of job_id on public.ccf_date_requests for each row execute function public._ccf_link_open();

-- As before, but without the PIN.
create or replace function public._ccf_date_order(r public.ccf_date_requests, p_state text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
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
  if p_state = 'booked' then
    -- once the couple has locked their planner, this link gives only the way to it
    if exists (select 1 from public.couple_links l where l.code = j->'couple'->>'code' and not l.open) then return jsonb_build_object('code', j->'couple'->'code', 'locked', true); end if;
    o := o || jsonb_build_object('code', j->'couple'->'code');
  end if;
  return o;
end $$;

-- ---------- links for other people ----------
create or replace function public._couple_person(p_code text, p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', x->>'name', 'rel', coalesce(x->>'rel',''), 'phone', x->>'phone') from public.couple_data d, jsonb_array_elements(d.data) x
   where d.code = p_code and d.section = 'people' and x->>'id' = p_id and coalesce(x->>'phone','') <> '' limit 1 $$;
-- A driver sees the trips that carry their name: who travels, when, from where to where, with the map and the number there. No other plan.
-- The wedding day: as the couple typed it, else from the job
create or replace function public._couple_day(p_code text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select nullif(data->>'date','') from public.couple_data where code = p_code and section = 'times'),
    (select coalesce(min(e->>'date') filter (where e->>'name' ~* 'wedding|kaly|muhur'), min(e->>'date')) from public.docs j, public.couple_links l, jsonb_array_elements(coalesce(j.data->'events','[]')) e
      where l.code = p_code and j.path = 'co/ccf/jobs/' || l.job_id and e->>'date' <> '')) $$;
create or replace function public._couple_trips(p_code text, p_driver text) returns jsonb
language sql stable security definer set search_path = public as $$
  with pl as (select x->>'id' id, jsonb_build_object('label', coalesce(x->>'label',''), 'name', coalesce(x->>'name',''), 'addr', coalesce(x->>'addr',''), 'map', coalesce(x->>'map',''),
                'room', coalesce(x->>'room',''), 'contact', coalesce(x->>'contact',''), 'phone', coalesce(x->>'phone','')) p
              from public.couple_data d, jsonb_array_elements(d.data) x where d.code = p_code and d.section = 'places')
  select coalesce(jsonb_agg(jsonb_build_object('date', coalesce(nullif(v->>'date',''), public._couple_day(p_code)),
            'time', v->>'time', 'who', v->>'who', 'min', v->>'min', 'car', v->>'car', 'from', f.p, 'to', t.p) order by v->>'date', v->>'time'), '[]'::jsonb)
  from public.couple_data d cross join lateral jsonb_array_elements(d.data) v left join pl f on f.id = v->>'from' left join pl t on t.id = v->>'to'
  where d.code = p_code and d.section = 'legs' and lower(trim(v->>'driver')) = lower(trim(p_driver)) $$;
create or replace function public.couple_share_rows(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'at'), '[]'::jsonb) from (
    select jsonb_build_object('key', key, 'kind', kind, 'name', name, 'by', made_by, 'at', made_at, 'seen', seen_at, 'contact', contact) x from public.couple_share where code = p_code and removed_at is null
    union all
    select jsonb_build_object('key', v.key, 'kind', 'vendor', 'ref', v.vid, 'name', coalesce(nullif(i->>'name',''), i->>'role', 'Vendor'), 'role', i->>'role', 'at', v.created_at, 'seen', v.seen_at, 'contact', v.contact)
      from public.couple_vendor v left join lateral (select y i from public.couple_data d, jsonb_array_elements(d.data) y where d.code = v.code and d.section = 'vendors' and y->>'id' = v.vid limit 1) q on true
     where v.code = p_code and i is not null) t $$;
-- p_kind admin | view (p_ref = the person's name), vendor (p_ref = the vendor's id), driver (p_ref = the name on the trips)
create or replace function public.couple_share_make(p_code text, p_pin text, p_kind text, p_ref text, p_contact text, p_by text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare jid text := public.couple_check(p_code, p_pin); k text; n text := left(trim(coalesce(p_ref,'')), 60); r jsonb; c text := nullif(left(trim(coalesce(p_contact,'')),40),'');
begin
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  if n = '' then return jsonb_build_object('error','name'); end if;
  if c is not null and public._couple_person(p_code, c) is null then return jsonb_build_object('error','contact'); end if;
  if p_kind = 'vendor' then
    r := public.couple_vendor_link(p_code, p_pin, n);
    if r ? 'error' then return r; end if;
    k := r->>'key'; update public.couple_vendor set contact = c where key = k;
  elsif p_kind in ('admin','view','driver') then
    if p_kind = 'driver' and public._couple_trips(p_code, n) = '[]' then return jsonb_build_object('error','gone'); end if;
    perform pg_advisory_xact_lock(hashtext('couple_share' || p_code));
    if p_kind = 'driver' then update public.couple_share set contact = c where code = p_code and kind = 'driver' and lower(name) = lower(n) and removed_at is null returning key into k; end if;
    if k is null then
      if (select count(*) from public.couple_share where code = p_code and made_at > now() - interval '1 day') >= 60 then return jsonb_build_object('error','full'); end if;
      k := encode(gen_random_bytes(16),'hex');
      insert into public.couple_share(key, code, kind, name, contact, made_by) values (k, p_code, p_kind, n, c, left(coalesce(p_by,''),60));
    end if;
  else return jsonb_build_object('error','kind'); end if;
  return jsonb_build_object('ok', true, 'key', k, 'shares', public.couple_share_rows(p_code));
end $$;
-- Stop one link. It never opens again; a new one can be made any time.
create or replace function public.couple_share_stop(p_code text, p_pin text, p_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare jid text := public.couple_check(p_code, p_pin);
begin
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  update public.couple_share set removed_at = now() where code = p_code and key = p_key and removed_at is null;
  delete from public.couple_vendor where code = p_code and key = p_key;
  return jsonb_build_object('ok', true, 'shares', public.couple_share_rows(p_code));
end $$;
-- People who only look get their own name for each gallery, so the gallery can refuse choices and notes from them.
create or replace function public._gallery_look_key(p_key text, p_id text) returns text language sql immutable as $$ select 'look-' || p_key || '-' || left(md5(p_id),10) $$;
-- Picture addresses of galleries made before 30 Dec 2026 hold the gallery's own name (data.dir is the separate folder of newer ones), and that name
-- opens the choosing page. So people who only look get no older gallery at all, not even its small pictures.
-- Used inside the gallery functions: the real gallery behind such a name, while that link is still allowed.
create or replace function public.gallery_look(p_g text) returns text
language sql stable security definer set search_path = public as $$
  select g.id::text from public.couple_share s join public.couple_links l on l.code = s.code and l.active join public.gallery g on g.job_id = l.job_id
   where p_g like 'look-%' and s.key = split_part(p_g,'-',2) and s.kind = 'view' and s.removed_at is null and coalesce(g.data->>'dir','') <> '' and public._gallery_look_key(s.key, g.id::text) = p_g limit 1 $$;
-- An admin or view link. p_args are the arguments of the named function without code and PIN.
create or replace function public.couple_as(p_key text, p_fn text, p_args jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.couple_share; r jsonb; a jsonb := coalesce(p_args,'{}'::jsonb); c text; t text; g record;
begin
  if length(coalesce(p_key,'')) <> 32 then return jsonb_build_object('error','stopped'); end if;
  select x.* into s from public.couple_share x join public.couple_links l on l.code = x.code and l.active where x.key = p_key and x.kind in ('admin','view') and x.removed_at is null;
  if not found then return jsonb_build_object('error','stopped'); end if;
  if s.kind = 'view' and coalesce(p_fn,'') not in ('couple_open','couple_more','couple_file_get') then return jsonb_build_object('error','viewonly'); end if;
  c := s.code; perform set_config('ccf.share', s.key, true);
  r := case p_fn
    when 'couple_open' then public.couple_open(c, '')
    when 'couple_more' then public.couple_more(c, '')
    when 'couple_put' then public.couple_put(c, '', a->>'p_section', a->>'p_id', nullif(a->'p_data','null'::jsonb), a->>'p_by')
    when 'couple_save' then public.couple_save(c, '', a->>'p_section', a->'p_data', a->>'p_by')
    when 'couple_file_add' then public.couple_file_add(c, '', a->>'p_kind', a->>'p_name', a->>'p_mime', a->>'p_b64', a->>'p_by')
    when 'couple_file_get' then public.couple_file_get(c, '', (a->>'p_id')::uuid)
    when 'couple_file_del' then public.couple_file_del(c, '', (a->>'p_id')::uuid)
    when 'couple_chat_get' then public.couple_chat_get(c, '')
    when 'couple_chat_send' then public.couple_chat_send(c, '', a->>'p_body', (a->>'p_file')::uuid, a->>'p_by')
    when 'couple_vendor_link' then public.couple_vendor_link(c, '', a->>'p_vid')
    when 'couple_agree' then public.couple_agree(c, '', a->>'p_kind', a->>'p_action', a->>'p_version', a->>'p_note', a->>'p_by')
    when 'couple_share_make' then public.couple_share_make(c, '', a->>'p_kind', a->>'p_ref', a->>'p_contact', a->>'p_by')
    when 'couple_share_stop' then public.couple_share_stop(c, '', a->>'p_key')
    else jsonb_build_object('error','first') end;   -- the lock belongs to the first link
  perform set_config('ccf.share', '', true);
  if s.kind = 'view' then
    if p_fn = 'couple_open' and not r ? 'error' then
      r := r || jsonb_build_object('money', null, 'galleries', (select coalesce(jsonb_agg(x || jsonb_build_object('id', public._gallery_look_key(s.key, x->>'id')) order by n), '[]') from jsonb_array_elements(r->'galleries') with ordinality e(x,n) join public.gallery y on y.id::text = x->>'id' and coalesce(y.data->>'dir','') <> ''),
        'held', exists (select 1 from jsonb_array_elements(r->'galleries') x join public.gallery y on y.id::text = x->>'id' and coalesce(y.data->>'dir','') = ''));
      -- links to our own gallery open the same looking-only way
      for g in select id::text id, coalesce(data->>'dir','') = '' old from public.gallery where job_id = (select job_id from public.couple_links where code = c) loop
        if g.old then r := jsonb_set(r, '{job,links}', coalesce((select jsonb_object_agg(k, v) from jsonb_each(r->'job'->'links') e(k,v) where position(g.id in v::text) = 0), '{}')); end if;
        t := replace((r->'job')::text, 'g=' || g.id, 'g=' || public._gallery_look_key(s.key, g.id)); r := jsonb_set(r, '{job}', t::jsonb);
      end loop;
      -- the full film is for the couple and those who can edit; someone who only looks keeps what is in a gallery of ours
      r := jsonb_set(r, '{job,links}', coalesce((select jsonb_object_agg(k, v) from jsonb_each(r->'job'->'links') e(k,v) where k not in ('vpreview','vdelivered') or v::text like '%g=look-%'), '{}'));
    end if;
    if p_fn = 'couple_more' then r := (r - 'lines' - 'approvals' - 'unread' - 'vendors' - 'shares') || '{"unread":0}'; end if;
    if p_fn = 'couple_file_get' and not exists (select 1 from public.couple_file where id = (a->>'p_id')::uuid and code = c and kind in ('face','mood')) then return jsonb_build_object('error','gone'); end if;
  end if;
  if p_fn = 'couple_open' then
    update public.couple_share set seen_at = coalesce(seen_at, now()) where key = s.key;
    r := r || jsonb_build_object('as', jsonb_build_object('kind', s.kind, 'name', s.name));
  end if;
  return r;
end $$;
-- What a vendor or a driver sees. The vendor part is as before, plus the one person of the family they may call.
create or replace function public.couple_vendor_open(p_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.couple_vendor; h public.couple_share; v jsonb; s jsonb; j jsonb;
begin
  if p_key is null or length(p_key) < 32 or not public.couple_opt('vendor') then return null; end if;
  select x.* into h from public.couple_share x join public.couple_links l on l.code = x.code and l.active where x.key = p_key and x.kind = 'driver' and x.removed_at is null;
  if found then
    select d.data into j from public.docs d join public.couple_links l on d.path = 'co/ccf/jobs/' || l.job_id where l.code = h.code;
    update public.couple_share set seen_at = coalesce(seen_at, now()) where key = p_key;
    return jsonb_build_object('kind', 'driver', 'opts', public.couple_opts_public()->'on', 'couple', coalesce(j->>'client',''), 'name', h.name, 'trips', public._couple_trips(h.code, h.name), 'call', public._couple_person(h.code, h.contact));
  end if;
  select x.* into r from public.couple_vendor x join public.couple_links l on l.code = x.code and l.active where x.key = p_key;
  if not found then return null; end if;
  s := public.couple_vendor_slot(r.code, r.vid);
  if s is null then return null; end if;
  select x into v from public.couple_data d, jsonb_array_elements(d.data) x where d.code = r.code and d.section = 'vendors' and x->>'id' = r.vid;
  select d.data into j from public.docs d join public.couple_links l on d.path = 'co/ccf/jobs/' || l.job_id where l.code = r.code;
  update public.couple_vendor set seen_at = coalesce(seen_at, now()) where key = p_key;
  return jsonb_build_object('opts', public.couple_opts_public()->'on', 'couple', coalesce(j->>'client',''), 'role', v->>'role', 'name', v->>'name', 'slot', s, 'wday', public._couple_day(r.code),
    'status', case when r.answered_at is not null and r.slot is distinct from s then 'changed' else r.status end,
    'from', r.t_from, 'to', r.t_to, 'note', r.note, 'at', r.answered_at, 'call', public._couple_person(r.code, r.contact));
end $$;
revoke all on function public._gallery_look_key(text,text), public.gallery_look(text), public._couple_person(text,text), public._couple_day(text), public._couple_trips(text,text), public.couple_share_rows(text), public.couple_share_make(text,text,text,text,text,text),
  public.couple_share_stop(text,text,text), public.couple_as(text,text,jsonb), public.couple_vendor_open(text) from public, anon, authenticated;
grant execute on function public.couple_share_make(text,text,text,text,text,text), public.couple_share_stop(text,text,text), public.couple_as(text,text,jsonb), public.couple_vendor_open(text) to anon, authenticated;
-- The owner asked for vendor and driver links on 30 Dec 2026, so this part is switched on. The rest stays as the owner set it.
update public.couple_opts set data = data || '{"vendor":"on"}' where id = 1;

create or replace function public.couple_more(p_code text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare jid text;
begin
  jid := public.couple_check(p_code, p_pin);
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  return jsonb_build_object(
    'open', (select open from public.couple_links where code = p_code),   -- 30 Dec 2026: does the link open without a PIN
    'shares', public.couple_share_rows(p_code),
    'opts', public.couple_opts_public(), 'lines', public.couple_money_lines(jid), 'shoot', public.couple_shoot_day(jid),
    'style', (select data->>'style' from public.docs where path = 'co/ccf/jobs/' || jid),
    'unread', (select count(*) from public.couple_chat where code = p_code and side = 'studio' and read_at is null),
    'vendors', coalesce((select jsonb_object_agg(vid, jsonb_build_object('key', key, 'from', t_from, 'to', t_to, 'note', note, 'seen', seen_at, 'at', answered_at,
         'status', case when answered_at is not null and slot is distinct from public.couple_vendor_slot(p_code, vid) then 'changed' else status end))
       from public.couple_vendor where code = p_code), '{}'::jsonb),
    'approvals', coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'action',action,'version',version,'note',note,'by',by_name,'at',at) order by id)
       from public.couple_approval where code = p_code), '[]'::jsonb));
end $$;

-- ---------- not booking ----------
alter table public.ccf_date_requests add column if not exists cancelled_at timestamptz;
alter table public.ccf_date_requests add column if not exists k text;       -- the customer's own price page link (?k=) they asked through
alter table public.ccf_date_requests add column if not exists undo jsonb;   -- how things were before "Not booking"

create or replace function public._ccf_date_state(r public.ccf_date_requests) returns text
language sql stable security definer set search_path = public as $$
  select case
    when r.cancelled_at is not null then 'closed'
    when r.job_id is not null then case
      when not exists (select 1 from public.docs where path = 'co/ccf/jobs/' || r.job_id and coalesce(data->>'status','') <> 'cancelled') then 'talk'   -- the job was cancelled
      when exists (select 1 from public._ccf_pays(r.job_id) x where (x->>'amt')::numeric > 0 and not coalesce((x->>'chk')::boolean,false)) then 'booked'
      when exists (select 1 from public._ccf_pays(r.job_id) x where (x->>'amt')::numeric > 0) then 'paid' else 'confirmed' end
    when r.status = 'free' and not r.opened and public._ccf_day_busy(r.day) then 'talk'
    when r.status = 'free' and r.req is not null then 'requested'
    else r.status end $$;

-- What a link shows. As before; a locked planner's link gives only the way in, a closed one only the date.
create or replace function public.ccf_date_status(p_token text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r public.ccf_date_requests; st text; o jsonb;
begin
  perform public.ccf_date_settle();
  select * into r from public.ccf_date_requests where token_hash = encode(digest(coalesce(p_token,''),'sha256'),'hex');
  if r.id is null then return jsonb_build_object('error','not found'); end if;
  st := public._ccf_date_state(r); o := public._ccf_date_order(r, st);
  if o ? 'locked' then return jsonb_build_object('status', st, 'order', o, 'date', to_char(r.day,'YYYY-MM-DD')); end if;
  return jsonb_build_object('status', st, 'sure', coalesce(r.answered_by,'') = 'owner', 'order', o, 'only_wedding', not (r.opened and public._ccf_day_busy(r.day)), 'date', to_char(r.day,'YYYY-MM-DD'), 'bride', r.bride, 'groom', r.groom,
    'phone', r.phone, 'venue', r.venue, 'replyBy', r.created_at + interval '1 hour');
end $$;

-- "Only one link to the customer, from the start to the finish": the price page link the owner sends (?k=) goes on into the customer's own
-- request, and from there into their planner. So it is a key now: new ones are twice as long. Links made before stay as they are.
alter table public.ccf_plan_links add column if not exists token text;      -- the newest date request made through this link
-- GLO Books, owner only. act: list | make (arg = name) | name (arg = code, more = new name) | remove | back (arg = code) | on | off
create or replace function public.ccf_plan_desk(act text, arg text default null, more text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c text; n text;
begin
  if coalesce(public.pin_who(),'') not like 'owner|%' then return jsonb_build_object('error','owner only'); end if;
  if act in ('make','name') then
    n := left(trim(coalesce(case act when 'make' then arg else more end,'')), 80);
    if n = '' then return jsonb_build_object('error','name needed'); end if;
  end if;
  if act = 'make' then
    c := encode(gen_random_bytes(12), 'hex');
    insert into public.ccf_plan_links(code, name) values (c, n);
  elsif act = 'name' then update public.ccf_plan_links set name = n where code = arg;
  elsif act = 'remove' then update public.ccf_plan_links set removed_at = now() where code = arg and removed_at is null;
  elsif act = 'back' then update public.ccf_plan_links set removed_at = null where code = arg;
  elsif act = 'on' then update public.ccf_plan_count set is_on = true, since = coalesce(since, now()) where one;   -- the live server refuses an update without WHERE
  elsif act = 'off' then update public.ccf_plan_count set is_on = false where one;
  elsif act is distinct from 'list' then return jsonb_build_object('error','unknown'); end if;
  return (select jsonb_build_object('on', k.is_on, 'since', k.since, 'new', c,
    'links', (select coalesce(jsonb_agg(jsonb_build_object('code', l.code, 'name', l.name, 'made', l.made_at, 'gone', l.removed_at is not null) order by l.made_at desc), '[]') from public.ccf_plan_links l),
    -- the last 30 days of everybody, and every visit through a customer's link
    'visits', (select coalesce(jsonb_agg(jsonb_build_object('at', x.started_at, 's', x.secs, 'k', x.code, 'first', x.first) order by x.started_at desc), '[]')
      from (select * from public.ccf_plan_visits where code is not null or started_at > now() - interval '30 days' order by started_at desc limit 5000) x))
    from public.ccf_plan_count k);
end $$;

-- The page tells us once which customer link the request came through. Only a request without one, only a link that exists.
create or replace function public.ccf_date_from(p_token text, p_k text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  update public.ccf_date_requests r set k = p_k where r.token_hash = encode(digest(coalesce(p_token,''),'sha256'),'hex') and r.k is null
    and exists (select 1 from public.ccf_plan_links l where l.code = p_k);
  if not found then return false; end if;
  update public.ccf_plan_links set token = p_token where code = p_k;
  return true;
end $$;
-- Where a customer link leads now: {} = the prices, token = their own request, code = their planner (a quotation from GLO Books that became a job)
create or replace function public.ccf_plan_next(p_k text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c text; t text;
begin
  if coalesce(p_k,'') !~ '^[0-9a-f]{12,24}$' or not exists (select 1 from public.ccf_plan_links where code = p_k) then return '{}'; end if;
  select l.code into c from public.docs q join public.docs j on j.path = 'co/ccf/jobs/' || (q.data->>'jobId') and coalesce(j.data->>'status','') <> 'cancelled'
    join public.couple_links l on l.job_id = q.data->>'jobId' and l.active
   where q.coll = 'co/ccf/quotes' and q.data->>'link' = p_k and q.data->>'status' = 'booked' limit 1;
  if c is not null then return jsonb_build_object('code', c); end if;
  select token into t from public.ccf_plan_links where code = p_k;
  return case when t is null then '{}'::jsonb else jsonb_build_object('token', t) end;
end $$;

-- GLO Books, Quotations: every quotation that came from a customer's link and is not over
create or replace function public.ccf_link_list() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(public.pin_who(),'') not like 'owner|%' then return '[]'::jsonb; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'date', to_char(r.day,'YYYY-MM-DD'), 'bride', r.bride, 'groom', r.groom, 'phone', r.phone, 'status', public._ccf_date_state(r),
      'pkg', r.req->'quote'->'pkg', 'total', r.req->'quote'->'total', 'no', (select j.data->'no' from public.docs j where j.path = 'co/ccf/jobs/' || r.job_id), 'k', r.k, 'at', r.created_at, 'closed', r.cancelled_at)
      order by r.created_at desc), '[]'::jsonb) from public.ccf_date_requests r where r.day >= (now() at time zone 'Asia/Colombo')::date);
end $$;

-- Owner only. p_on true = not booking, false = bring back. p_req = a date request, p_quote = a quotation in GLO Books; the other one is found
-- by the customer link saved on both, or by the same phone number and day. Nothing is deleted and nobody is messaged.
create or replace function public.ccf_link_cancel(p_req uuid, p_quote text, p_on boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.ccf_date_requests; q record; qd jsonb; u jsonb := '{}'; ks text[]; busy boolean := false; js text; l9 text;
begin
  if coalesce(public.pin_who(),'') not like 'owner|%' then raise exception 'not allowed'; end if;
  if p_quote is not null then
    select data into qd from public.docs where path = 'co/ccf/quotes/' || p_quote for update;
    if qd is null then return jsonb_build_object('ok', false, 'error', 'gone'); end if;
    if qd->>'status' = 'booked' then return jsonb_build_object('ok', false, 'error', 'booked'); end if;
    l9 := right(regexp_replace(coalesce(qd->>'phone',''),'\D','','g'),9);
    select x.* into r from public.ccf_date_requests x where (x.cancelled_at is null) = p_on and (x.k = nullif(qd->>'link','') or (length(l9) = 9 and right(regexp_replace(x.phone,'\D','','g'),9) = l9
        and exists (select 1 from jsonb_array_elements(coalesce(qd->'events','[]')) e where e->>'date' = to_char(x.day,'YYYY-MM-DD')))) order by x.created_at desc limit 1 for update;
  else
    select * into r from public.ccf_date_requests where id = p_req for update;
    if r.id is null then return jsonb_build_object('ok', false, 'error', 'gone'); end if;
  end if;
  if r.id is not null then l9 := right(regexp_replace(r.phone,'\D','','g'),9); end if;
  if p_on then
    if r.id is not null and r.cancelled_at is null then
      if public._ccf_date_state(r) in ('paid','booked') then return jsonb_build_object('ok', false, 'error', 'paid'); end if;
      if r.job_id is not null then
        select data->>'status' into js from public.docs where path = 'co/ccf/jobs/' || r.job_id for update;
        if js is not null and js <> 'cancelled' then
          update public.docs set data = jsonb_set(data, '{status}', '"cancelled"'), updated_at = clock_timestamp() where path = 'co/ccf/jobs/' || r.job_id;
          u := u || jsonb_build_object('job', js);
        end if;
      end if;
      update public.ccf_date_requests set cancelled_at = now(), undo = u where id = r.id;
    end if;
    for q in select path, data from public.docs where coll = 'co/ccf/quotes' and coalesce(data->>'status','draft') not in ('booked','lost') and (path = 'co/ccf/quotes/' || p_quote or (r.id is not null and (data->>'link' = r.k or
        (right(regexp_replace(coalesce(data->>'phone',''),'\D','','g'),9) = l9 and exists (select 1 from jsonb_array_elements(coalesce(data->'events','[]')) e where e->>'date' = to_char(r.day,'YYYY-MM-DD')))))) for update loop
      update public.docs set data = q.data || jsonb_build_object('status', 'lost', 'was', coalesce(q.data->>'status','draft'), 'lostReq', r.id), updated_at = clock_timestamp() where path = q.path;
    end loop;
    ks := array_remove(array[r.k, qd->>'link'], null);
    update public.ccf_plan_links set removed_at = now() where code = any(ks) and removed_at is null;
  else
    if r.id is not null and r.cancelled_at is not null then
      if r.undo ? 'job' then
        busy := public._ccf_day_busy(r.day) and not coalesce(r.opened, false);   -- somebody else has the day now: the couple's link then says "let us talk". Where the owner had opened a busy day for them, it comes back as it was
        if not busy then update public.docs set data = jsonb_set(data, '{status}', r.undo->'job'), updated_at = clock_timestamp() where path = 'co/ccf/jobs/' || r.job_id; end if;
      end if;
      update public.ccf_date_requests set cancelled_at = null, undo = null where id = r.id;
    end if;
    update public.docs set data = (data - 'was' - 'lostReq') || jsonb_build_object('status', coalesce(data->>'was','sent')), updated_at = clock_timestamp()
      where coll = 'co/ccf/quotes' and data->>'status' = 'lost' and (path = 'co/ccf/quotes/' || p_quote or data->>'lostReq' = r.id::text);
    ks := array_remove(array[r.k, qd->>'link'], null);
    update public.ccf_plan_links set removed_at = null where code = any(ks);
  end if;
  return jsonb_build_object('ok', true, 'req', r.id is not null, 'busy', busy);
end $$;
revoke all on function public._ccf_date_state(public.ccf_date_requests), public._ccf_date_order(public.ccf_date_requests,text), public.ccf_date_status(text), public.ccf_date_from(text,text), public.ccf_plan_next(text), public.ccf_link_list(), public.ccf_link_cancel(uuid,text,boolean) from public, anon, authenticated;
grant execute on function public.ccf_date_status(text), public.ccf_date_from(text,text), public.ccf_plan_next(text) to anon, authenticated;
grant execute on function public.ccf_link_list(), public.ccf_link_cancel(uuid,text,boolean) to authenticated;

select 'one link is ready: ' || count(*) || ' of 10 functions' as result from pg_proc where pronamespace = 'public'::regnamespace
  and proname in ('couple_pin_set','couple_share_make','couple_share_stop','couple_as','gallery_look','ccf_date_from','ccf_plan_next','ccf_link_list','ccf_link_cancel','_ccf_link_open');

/* undo: every couple needs a PIN again, so first give a new PIN (GLO Books, the job, New PIN) to each couple this lists:
   select job_id from public.couple_links where active and open;
drop trigger if exists ccf_link_open on public.ccf_date_requests; drop function if exists public._ccf_link_open(), public.couple_pin_set(text,text,text), public._couple_job_note(text,jsonb);
drop function if exists public.couple_as(text,text,jsonb), public.couple_share_make(text,text,text,text,text,text), public.couple_share_stop(text,text,text), public.ccf_date_from(text,text), public.ccf_plan_next(text), public.ccf_link_list(), public.ccf_link_cancel(uuid,text,boolean);
then run setup-couple.sql, the functions couple_more and couple_vendor_open from setup-planner.sql, and _ccf_date_state, _ccf_date_order and ccf_date_status from setup-date-check.sql again. Keep the table and the columns. */
