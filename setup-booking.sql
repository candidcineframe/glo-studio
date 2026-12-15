-- Candid Cine Frame couple link booking (quote.html), 15 Dec 2026. Safe to run again.
-- 1) ccf_public_offer() now also returns the bank details printed on invoices (for the deposit step).
-- 2) ccf_public_book(p): a couple books from the link. The SERVER prices it again from Settings
--    (never trusts the page's total), makes the job (next job number), the money record with the
--    advance marked "to confirm" (chk) and a receipt number, the couple's private link + PIN,
--    and an item on the owner's dashboard. Payment is verified later against the bank statement.
-- 3) ccf_public_enquire(p): "pay cash at the showroom / talk first" -> saved as an enquiry (leads).

create or replace function public.ccf_public_offer() returns jsonb
language sql stable security definer set search_path = public as $$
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
$$;
revoke all on function public.ccf_public_offer() from public;
grant execute on function public.ccf_public_offer() to anon, authenticated;

create or replace function public.ccf_public_book(p jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  s jsonb; pk jsonb; ex jsonb; e jsonb;
  phone text := regexp_replace(coalesce(p->>'phone',''), '[^0-9+]', '', 'g');
  client text := left(trim(coalesce(p->>'client','')), 80);
  adv numeric := coalesce((p->>'advance')::numeric, 0);
  sheets int := greatest(0, least(80, coalesce((p->>'sheets')::int, 0)));
  extras jsonb := '[]'::jsonb; lines jsonb := '[]'::jsonb; ask text[] := '{}';
  total numeric; q int; pr numeric; jno int; rno int; jid text; code text; pin text;
  now_t text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  evs jsonb; first_date text; proof jsonb; title text; recent int;
begin
  select data into s from public.docs where path = 'co/ccf/cfg/settings';
  if client = '' or length(regexp_replace(phone,'\D','','g')) < 9 then return jsonb_build_object('error','name and phone needed'); end if;
  if length(p::text) > 900000 then return jsonb_build_object('error','too large'); end if;
  -- no more than 3 link bookings from one phone in a day
  select count(*) into recent from public.docs where coll = 'co/ccf/jobs' and data->>'src' = 'link'
     and right(regexp_replace(data->>'phone','\D','','g'),9) = right(regexp_replace(phone,'\D','','g'),9)
     and updated_at > now() - interval '1 day';
  if recent >= 3 then return jsonb_build_object('error','already booked today, we will call you'); end if;

  select x into pk from jsonb_array_elements(s->'packages') x
   where x->>'id' = p->>'pkg' and coalesce((x->>'web')::boolean, true);
  if pk is null then return jsonb_build_object('error','package not found'); end if;
  total := coalesce((pk->>'price')::numeric, 0);

  -- extras priced again from Settings (0 = we quote it later)
  for ex in select * from jsonb_array_elements(coalesce(s->'web'->'extras','[]')) loop
    q := greatest(0, least(24, coalesce((p->'qty'->>(ex->>'id'))::int, 0)));
    if q = 0 then continue; end if;
    pr := coalesce((ex->>'price')::numeric, 0);
    if pr > 0 then
      extras := extras || jsonb_build_array(jsonb_build_object('desc', ex->>'name', 'qty', q, 'rate', pr, 'disc', 0, 'amt', q * pr));
    else ask := ask || (ex->>'name'); end if;
  end loop;
  if sheets > 0 and coalesce((pk->>'album')::boolean, false) then
    pr := coalesce((s->>'extraSheet')::numeric, 0);
    extras := extras || jsonb_build_array(jsonb_build_object('desc','Extra album sheets','qty',sheets,'rate',pr,'disc',0,'amt',sheets*pr));
  end if;
  total := total + coalesce((select sum((x->>'amt')::numeric) from jsonb_array_elements(extras) x), 0);
  if adv < 0 or adv > total then adv := 0; end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', 'w' || substr(md5(random()::text),1,8),
           'date', case when coalesce(x->>'date','') ~ '^\d{4}-\d{2}-\d{2}$' then x->>'date' else '' end,
           'name', left(coalesce(x->>'name','Wedding'),60), 'time', left(coalesce(x->>'time',''),20),
           'venue', left(coalesce(x->>'venue',''),120), 'crew', '[]'::jsonb)), '[]'::jsonb)
    into evs from jsonb_array_elements(coalesce(p->'events','[]')) x;
  select min(x->>'date') into first_date from jsonb_array_elements(evs) x where x->>'date' <> '';

  select greatest(coalesce((s->>'jobFloor')::int,0),
                  coalesce((select max((data->>'no')::int) from public.docs where coll='co/ccf/jobs' and data->>'no' ~ '^\d+$'),0)) + 1
    into jno;
  select coalesce(max((x->>'rno')::int),0) + 1 into rno
    from public.docs d, jsonb_array_elements(coalesce(d.data->'pays','[]')) x
   where d.coll = 'co/ccf/money' and x->>'rno' ~ '^\d+$';
  jid := 'L' || to_char(now(),'YYMMDD') || substr(md5(random()::text),1,6);
  code := array_to_string(array(select substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random()*31)::int, 1) from generate_series(1,14)), '');
  pin := lpad((floor(random()*1000000))::int::text, 6, '0');
  title := coalesce(nullif(p->>'type',''),'Wedding') || ' – ' || client;
  proof := case when p->'slip' ? 'data' and left(p->'slip'->>'data',11) = 'data:image/'
                then jsonb_build_object('data', p->'slip'->>'data', 'name', left(coalesce(p->'slip'->>'name','slip.jpg'),80), 'type','image/jpeg') else null end;

  insert into public.docs(path, coll, data, ts, updated_at) values ('co/ccf/jobs/' || jid, 'co/ccf/jobs', jsonb_build_object(
    'no', jno, 'title', title, 'client', client, 'phone', phone, 'email', left(coalesce(p->>'email',''),120),
    'kind','event', 'pkg', pk->>'id', 'incl', pk->>'includes',
    'photo', coalesce((pk->>'photo')::boolean,true), 'video', coalesce((pk->>'video')::boolean,false),
    'album', coalesce((pk->>'album')::boolean,false), 'albumSheets', nullif(coalesce((pk->>'sheets')::int,0) + sheets, 0),
    'frames', pk->'frames', 'events', evs, 'contacts', '[]'::jsonb, 'files', '[]'::jsonb,
    'team', jsonb_build_object('photo','','album','','video',''),
    'notes', '🔗 Booked by the couple on the client link ' || to_char(now() at time zone 'Asia/Colombo','DD Mon YYYY HH24:MI') ||
             case when coalesce(p->>'style','') <> '' then E'\nWedding style: ' || left(p->>'style',60) else '' end ||
             case when array_length(ask,1) > 0 then E'\nPlease quote: ' || array_to_string(ask, ', ') else '' end ||
             case when coalesce(p->>'note','') <> '' then E'\nTheir note: ' || left(p->>'note',600) else '' end ||
             case when adv > 0 then E'\nAdvance by bank transfer: check the slip and the bank statement, then confirm.' else '' end,
    'steps', '{}'::jsonb, 'status', 'active', 'src', 'link', 'style', left(coalesce(p->>'style',''),60),
    'ts', now_t, 'by', 'couple',
    'couple', jsonb_build_object('code', code, 'pin', pin, 'ts', now_t)), now_t, now());

  insert into public.docs(path, coll, data, ts, updated_at) values ('co/ccf/money/' || jid, 'co/ccf/money', jsonb_build_object(
    'total', (pk->>'price')::numeric, 'pkgName', pk->>'name', 'extras', extras, 'disc', 0, 'pkgDisc', 0,
    'pays', case when adv > 0 then jsonb_build_array(jsonb_build_object('ts', now_t, 'amt', adv, 'method', 'Bank transfer',
              'note', 'Advance · sent by the couple from the link', 'by', 'couple', 'rno', rno, 'chk', true, 'proof', proof))
            else '[]'::jsonb end), now_t, now());

  insert into public.couple_links(code, job_id, pin_hash, created_by) values (code, jid, crypt(pin, gen_salt('bf')), 'link');

  insert into public.docs(path, coll, data, ts, updated_at) values ('co/ccf/ownerq/' || jid, 'co/ccf/ownerq', jsonb_build_object(
    'title', '💍 New booking from the link: job ' || jno || ' · ' || client,
    'detail', (pk->>'name') || ' · ' || coalesce(first_date,'date not set') || ' · total Rs ' || to_char(total,'FM999,999,999') ||
              case when adv > 0 then ' · advance Rs ' || to_char(adv,'FM999,999,999') || ' by bank transfer — slip ' || case when proof is null then 'not attached' else 'attached' end || ', check the bank and confirm' else ' · no advance yet' end ||
              ' · phone ' || phone,
    'kind', 'booking', 'tab', 'ccf', 'sub', 'jobs', 'by', 'couple', 'byName', client, 'ts', now_t, 'status', 'open'), now_t, now());

  return jsonb_build_object('ok', true, 'no', jno, 'rno', case when adv > 0 then rno else null end, 'code', code, 'pin', pin,
    'total', total, 'paid', adv, 'balance', total - adv, 'ask', to_jsonb(ask), 'pkg', pk->>'name', 'extras', extras,
    'due', case when first_date is null then null else to_char(first_date::date - coalesce((s->>'balanceDays')::int,14), 'YYYY-MM-DD') end,
    'at', now_t, 'bank', s->'invoiceBank', 'studio', jsonb_build_object('name', s->'name', 'legal', s->'legal', 'address', s->'address', 'phone', s->'phone'));
end $$;
revoke all on function public.ccf_public_book(jsonb) from public;
grant execute on function public.ccf_public_book(jsonb) to anon, authenticated;

create or replace function public.ccf_public_enquire(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare phone text := regexp_replace(coalesce(p->>'phone',''), '[^0-9+]', '', 'g'); id text; now_t text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if length(regexp_replace(phone,'\D','','g')) < 9 then return jsonb_build_object('error','phone needed'); end if;
  if length(p::text) > 20000 then return jsonb_build_object('error','too large'); end if;
  id := 'W' || to_char(now(),'YYMMDD') || substr(md5(random()::text),1,6);
  insert into public.docs(path, coll, data, ts, updated_at) values ('co/ccf/leads/' || id, 'co/ccf/leads', jsonb_build_object(
    'name', left(coalesce(p->>'client',''),80), 'phone', phone, 'type', left(coalesce(p->>'type','Wedding'),40),
    'date', case when coalesce(p->>'date','') ~ '^\d{4}-\d{2}-\d{2}$' then p->>'date' else '' end,
    'venue', left(coalesce(p->>'venue',''),120), 'style', left(coalesce(p->>'style',''),60),
    'want', left(coalesce(p->>'want',''),600), 'how', left(coalesce(p->>'how',''),40), 'note', left(coalesce(p->>'note',''),600),
    'src', 'link', 'by', 'couple', 'byName', 'Client link', 'ts', now_t), now_t, now());
  insert into public.docs(path, coll, data, ts, updated_at) values ('co/ccf/ownerq/' || id, 'co/ccf/ownerq', jsonb_build_object(
    'title', '📇 Enquiry from the link: ' || coalesce(nullif(p->>'client',''), phone),
    'detail', coalesce(p->>'want','') || ' · ' || coalesce(p->>'how','') || ' · phone ' || phone,
    'kind', 'lead', 'tab', 'ccf', 'sub', '', 'by', 'couple', 'byName', coalesce(p->>'client',''), 'ts', now_t, 'status', 'open'), now_t, now());
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.ccf_public_enquire(jsonb) from public;
grant execute on function public.ccf_public_enquire(jsonb) to anon, authenticated;
