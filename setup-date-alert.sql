-- Wedding date requests from candidcineframe.com/plan/ ring on Vasanth's phone, and can be answered there. NOT on the live database until Vasanth says yes.
-- Why: until 30 Dec 2026 a request only showed in GLO Books (CCF Dashboard, Needs you). Nothing rang, and after an hour the couple was told the day looks free.
-- First: deploy supabase/functions/staff-alert again (it knows the words for 'date' and 'datebook'). Then this script, then merge.
-- 'date' = a couple asks if a day is free. 'datebook' = a couple chose a package and wants to book. Only the owner's phones ring (staff_alert('take')).
-- The alert never has a name, number or date: that is in the app, behind the PIN. A fault here can never stop a couple's request from being saved.
-- Changes no existing function or table. Safe to run twice.
-- Undo: drop trigger "date alert" on public.ccf_date_requests; drop function public._sl_datealert(), public.date_need(text, text, jsonb);
create or replace function public._sl_datealert() returns trigger language plpgsql security definer set search_path = public as $$
declare kind text := case when tg_op = 'INSERT' then 'date' else 'datebook' end;
begin
  if not exists (select 1 from public.link_push) then return null; end if;
  insert into public.link_alert(id, co, k, ch) values (md5(kind || new.id || coalesce(new.req->>'at', '')), 'ccf', kind, '') on conflict (id) do nothing;
  perform public._sl_wake(); return null;
exception when others then raise warning 'date alert: %', sqlerrm; return null;
end $$;
drop trigger if exists "date alert" on public.ccf_date_requests;
create trigger "date alert" after insert or update of req on public.ccf_date_requests for each row when (new.job_id is null and (new.status = 'waiting' or new.req is not null)) execute function public._sl_datealert();

-- for Vasanth's phone: the open requests, and "free" or "not free". Same phone secret and same PIN rule as staff_link(). The same rules as ccf_date_answer():
-- a day with a job can't be answered "free" here, and a booking is only confirmed in GLO Books, where the prices are.
create or replace function public.date_need(p_token text, p_act text, p_arg jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public as $$
declare ph public.link_phones; who text; r public.ccf_date_requests; err text;
begin
  select * into ph from public.link_phones where token_hash = public._sl_hash(coalesce(p_token, '')) and not off;
  if ph.id is null then return '{"ok":false,"error":"phone"}'; end if;
  if ph.pin_at is null or ph.pin_at < now() - interval '18 hours' or exists (select 1 from public.staff_pins s where s.co = ph.co and s.sid = ph.sid and s.must_change) then return '{"ok":false,"error":"pin"}'; end if;
  select role into who from public._sl_people(ph.co) where id = ph.sid; if who is distinct from 'owner' then return '{"ok":false,"error":"who"}'; end if;
  if p_act in ('free', 'taken') then
    select * into r from public.ccf_date_requests where id::text = coalesce(p_arg->>'id', '') for update;
    if r.id is null or r.job_id is not null then err := 'gone';
    else
      perform pg_advisory_xact_lock(hashtext('ccf-day-' || r.day));   -- one day at a time, as in ccf_date_answer
      if p_act = 'free' and public._ccf_day_busy(r.day) then err := 'busy';
      else update public.ccf_date_requests set status = p_act, opened = false, answered_by = 'owner', answered_at = now(), seen = true where id = r.id; end if;
    end if;
  elsif p_act <> 'list' then return '{"ok":false,"error":"act"}'; end if;
  return jsonb_strip_nulls(jsonb_build_object('ok', err is null, 'error', err)) || jsonb_build_object('list', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'date', to_char(q.day, 'YYYY-MM-DD'), 'names', concat_ws(' & ', nullif(q.bride, ''), nullif(q.groom, '')), 'phone', q.phone, 'venue', q.venue,
      'st', q.state, 'ts', public._sl_iso(q.created_at), 'by', public._sl_iso(q.created_at + interval '1 hour'), 'busy', public._ccf_day_busy(q.day), 'pkg', q.req->'quote'->>'pkg', 'total', q.req->'quote'->'total',
      'jobs', (select coalesce(jsonb_agg(concat_ws(' ', '#' || (j.data->>'no'), coalesce(nullif(j.data->>'client', ''), j.data->>'title'))), '[]') from public.docs j where j.coll = 'co/ccf/jobs' and coalesce(j.data->>'status', '') <> 'cancelled'
        and exists (select 1 from jsonb_array_elements(coalesce(j.data->'events', '[]')) e where e->>'date' = to_char(q.day, 'YYYY-MM-DD')))) order by q.created_at)
    from (select d.*, public._ccf_date_state(d) state from public.ccf_date_requests d where d.job_id is null and d.day >= (now() at time zone 'Asia/Colombo')::date) q
    where q.state in ('waiting', 'talk', 'requested') or (q.state = 'free' and not q.opened and q.answered_by = 'auto' and not q.seen)), '[]'));
end $$;
revoke all on function public._sl_datealert(), public.date_need(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.date_need(text, text, jsonb) to anon;
