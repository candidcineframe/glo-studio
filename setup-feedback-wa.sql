-- Customer feedback in the staff app: the chat with that customer over GLO DIGITAL's own WhatsApp number. NOT on the live database until Vasanth has said yes.
-- Run after setup-staff-link.sql, setup-staff-alerts.sql, setup-feedback-alert.sql and the setup-whatsapp.sql that has wa_msg.ref. Goes with supabase/functions/whatsapp (feedback.mjs) and staff/feedback-chat.js.
-- Only the owner's own phone, with its secret and the PIN of the last 18 hours, the same rule as staff_link(). Changes no table and no rule of others. Safe to run twice.
-- When a customer whom we wrote to about feedback answers, Vasanth's phones ring: "A customer answered", never the name or the words. A fault here can never stop a WhatsApp message from being kept.
-- Undo: drop trigger "feedback answer" on public.wa_msg; drop function public._fbwa_answer(), public.feedback_wa(text, text, jsonb), public.feedback_wa_may(text, text), public._fbwa_who(text), public._fbwa_num(text);

-- the number as WhatsApp has it, or null when it can't be a mobile: the same rule as mobile() in core.mjs (tests/whatsapp.sql has the same examples)
create or replace function public._fbwa_num(p text) returns text language sql immutable set search_path = public as $$
  select case when x ~ '^947\d{8}$' or (abroad and x !~ '^94' and x ~ '^[1-9]\d{8,14}$') then x end from (select abroad, case when d ~ '^0\d{9}$' then '94' || substr(d, 2) when d ~ '^7\d{8}$' then '94' || d else d end x
    from (select coalesce(p, '') ~ '^\s*(\+|00)' abroad, regexp_replace(regexp_replace(coalesce(p, ''), '\D', '', 'g'), '^00', '') d) q) r $$;
-- whose phone is this? {ok, sid} only for the owner
create or replace function public._fbwa_who(p_token text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare ph public.link_phones; r text;
begin
  select * into ph from public.link_phones where token_hash = public._sl_hash(coalesce(p_token, '')) and not off;
  if ph.id is null then return '{"ok":false,"error":"phone"}'; end if;
  if ph.pin_at is null or ph.pin_at < now() - interval '18 hours' or exists (select 1 from public.staff_pins s where s.co = ph.co and s.sid = ph.sid and s.must_change) then return '{"ok":false,"error":"pin"}'; end if;
  select role into r from public._sl_people(ph.co) where id = ph.sid; if r is distinct from 'owner' then return '{"ok":false,"error":"who"}'; end if;
  return jsonb_build_object('ok', true, 'sid', (select id from public._sl_people('gd') where role = 'owner' limit 1));
end $$;

-- for the phone. list: what is new in each chat. get: the chat of one feedback (fb), the newest 60 messages; opening it marks it read
create or replace function public.feedback_wa(p_token text, p_act text, p_arg jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public as $$
declare w jsonb := public._fbwa_who(p_token); num text; r jsonb; rows jsonb; tried text;
begin
  if not (w->>'ok')::boolean then return w; end if;
  if p_act = 'list' then
    return jsonb_build_object('ok', true, 'list', coalesce((select jsonb_object_agg(f.id, jsonb_build_object('n', q.n, 'at', q.at, 'text', q.text, 'kind', q.kind))
      from (select z->>'id' id, public._fbwa_num(z->>'phone') num from jsonb_array_elements(public._sl_fb()) z) f
      join lateral (select count(*) n, max(m.at) at, (array_agg(left(m.body, 160) order by m.id desc))[1] text, (array_agg(m.kind order by m.id desc))[1] kind from public.wa_msg m join public.wa_chat c on c.phone = m.phone
        where m.phone = f.num and not m.out and m.id > c.read_id) q on q.n > 0
      -- only customers whom we wrote to about this feedback; anything else a customer writes is for GLO Books, Chat, Customers
      where exists (select 1 from public.wa_msg s where s.phone = f.num and s.ref like 'feedback:' || f.id || ':%')), '{}'));
  elsif p_act = 'get' then
    select z into r from jsonb_array_elements(public._sl_fb()) z where z->>'id' = p_arg->>'fb'; if r is null then return '{"ok":false,"error":"gone"}'; end if;
    num := public._fbwa_num(r->>'phone'); if num is null then return '{"ok":true,"can":false,"rows":[]}'; end if;
    update public.wa_chat set read_id = coalesce((select max(id) from public.wa_msg where phone = num), 0) where phone = num;
    select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'out', m.out, 'kind', m.kind, 'body', m.body, 'file', m.media is not null or m.path is not null, 'mime', m.mime, 'fname', m.fname, 'status', m.status, 'err', m.err, 'at', m.at) order by m.id), '[]') into rows
      from (select * from public.wa_msg where phone = num order by id desc limit 60) m;
    select m.status into tried from public.wa_msg m where m.ref = 'feedback:' || (r->>'id') || ':first';
    return jsonb_build_object('ok', true, 'can', true, 'rows', rows, 'first', tried, 'open', coalesce((select last_in > now() - interval '24 hours' from public.wa_chat where phone = num), false));
  end if;
  return '{"ok":false,"error":"act"}';
end $$;
-- for the server function whatsapp only: may this phone write to the customer of this feedback, and what does the message need to know
create or replace function public.feedback_wa_may(p_token text, p_fb text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare w jsonb := public._fbwa_who(p_token); r jsonb; num text;
begin
  if not (w->>'ok')::boolean then return null; end if;
  select z into r from jsonb_array_elements(public._sl_fb()) z where z->>'id' = p_fb; num := public._fbwa_num(r->>'phone'); if num is null then return null; end if;
  return jsonb_build_object('sid', w->>'sid', 'to', num, 'r', r, 'open', coalesce((select last_in > now() - interval '24 hours' from public.wa_chat where phone = num), false));
end $$;
-- the customer answers: one line for the alert. Only when we wrote to them about a feedback in the last 30 days
create or replace function public._fbwa_answer() returns trigger language plpgsql security definer set search_path = public as $$
declare fb text;
begin
  if new.at < now() - interval '2 hours' or not exists (select 1 from public.link_push) then return null; end if;
  select split_part(ref, ':', 2) into fb from public.wa_msg where phone = new.phone and out and ref like 'feedback:%' and status <> 'failed' and at > now() - interval '30 days' order by id desc limit 1; if fb is null then return null; end if;
  insert into public.link_alert(id, co, k, ch, imp) values (md5('fbwa:' || new.id), 'gd', 'fbreply', fb, true) on conflict (id) do nothing; perform public._sl_wake(); return null;
exception when others then raise warning 'feedback answer: %', sqlerrm; return null;
end $$;
drop trigger if exists "feedback answer" on public.wa_msg;
create trigger "feedback answer" after insert on public.wa_msg for each row when (not new.out) execute function public._fbwa_answer();
revoke all on function public._fbwa_num(text), public._fbwa_who(text), public._fbwa_answer(), public.feedback_wa_may(text, text), public.feedback_wa(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.feedback_wa(text, text, jsonb) to anon;
grant execute on function public.feedback_wa_may(text, text) to service_role;
