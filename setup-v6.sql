-- GLO Studio v6: "Today's plan" (fully automatic) + home logins can see the plan.
-- Paste the whole file into Supabase → SQL Editor → New query → Run. Safe to run again.
-- If the owner email ever changes, change it in the places marked OWNER below.

-- 1. Tools Supabase needs: pg_net (reads a web address) and pg_cron (runs on a timer)
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- 2. Where the plan comes from (the secret calendar address the owner pastes in the app)
create table if not exists public.plan_feed (
  id        int primary key default 1 check (id = 1),
  url       text,
  last_req  bigint,
  last_ok   timestamptz,
  last_err  text
);
alter table public.plan_feed enable row level security;
drop policy if exists "owner plan feed" on public.plan_feed;
create policy "owner plan feed" on public.plan_feed for all to authenticated
  using (lower(auth.jwt()->>'email') = 'vasanthan@msn.com')          -- OWNER
  with check (lower(auth.jwt()->>'email') = 'vasanthan@msn.com');    -- OWNER
grant select, insert, update on public.plan_feed to authenticated;
insert into public.plan_feed (id) values (1) on conflict do nothing;

-- 3. Ask for the calendar (answer arrives a few seconds later)
create or replace function public.plan_fetch() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare u text; r bigint;
begin
  if auth.uid() is not null and lower(coalesce(auth.jwt()->>'email','')) <> 'vasanthan@msn.com' then   -- OWNER
    raise exception 'owner only';
  end if;
  select url into u from public.plan_feed where id = 1;
  if u is null or u = '' then return 'no calendar address yet'; end if;
  select net.http_get(url := u, timeout_milliseconds := 20000) into r;
  update public.plan_feed set last_req = r where id = 1;
  return 'asked';
end $$;

-- 4. Read the answer and save today's plan into the software
create or replace function public.plan_store() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare r bigint; st int; c text; blk text; today text; dkey text; txt text; got text;
begin
  if auth.uid() is not null and lower(coalesce(auth.jwt()->>'email','')) <> 'vasanthan@msn.com' then   -- OWNER
    raise exception 'owner only';
  end if;
  select last_req into r from public.plan_feed where id = 1;
  if r is null then return 'nothing waiting'; end if;
  select status_code, content into st, c from net._http_response where id = r;
  if not found then return 'still waiting'; end if;
  if st is null or st <> 200 then
    update public.plan_feed set last_err = 'Calendar address answered ' || coalesce(st::text, 'nothing'), last_req = null where id = 1;
    return 'error';
  end if;
  c := replace(replace(replace(c, E'\r\n ', ''), E'\r\n\t', ''), E'\r', '');
  today := to_char((now() at time zone 'Asia/Colombo')::date, 'YYYYMMDD');
  dkey  := to_char((now() at time zone 'Asia/Colombo')::date, 'YYYY-MM-DD');
  got := null;
  foreach blk in array string_to_array(c, 'BEGIN:VEVENT') loop
    if position(('DTSTART;VALUE=DATE:' || today) in blk) > 0 and blk ~ E'\nSUMMARY:GLO PLAN' then
      txt := substring(blk from E'\nDESCRIPTION:([^\n]*)');
      if txt is not null then got := txt; end if;
    end if;
  end loop;
  if got is null then
    update public.plan_feed set last_err = 'No "GLO PLAN" event for today yet', last_req = null where id = 1;
    return 'no plan today';
  end if;
  got := replace(replace(replace(replace(replace(got, '\n', E'\n'), '\N', E'\n'), '\,', ','), '\;', ';'), '\\', '\');
  got := regexp_replace(got, '<br\s*/?>', E'\n', 'gi');
  got := regexp_replace(got, '<[^>]+>', '', 'g');
  insert into public.docs (path, coll, data, ts, updated_at)
  values ('co/gd/plan/' || dkey, 'co/gd/plan',
          jsonb_build_object('date', dkey, 'text', got, 'src', 'calendar', 'ts', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')),
          dkey, now())
  on conflict (path) do update set data = excluded.data, updated_at = now()
  where public.docs.data->>'text' is distinct from excluded.data->>'text';
  update public.plan_feed set last_ok = now(), last_err = null, last_req = null where id = 1;
  return 'saved';
end $$;
revoke all on function public.plan_fetch() from public, anon;
revoke all on function public.plan_store() from public, anon;
grant execute on function public.plan_fetch() to authenticated;
grant execute on function public.plan_store() to authenticated;

-- 5. Timer: every 30 minutes from 6:30 to 11:00 am Sri Lanka time (01:00–05:30 UTC)
select cron.unschedule(jobid) from cron.job where jobname in ('glo-plan-fetch', 'glo-plan-store');
select cron.schedule('glo-plan-fetch', '0,30 1-5 * * *', 'select public.plan_fetch()');
select cron.schedule('glo-plan-store', '*/2 1-5 * * *', 'select public.plan_store()');

-- 6. Raju and Prakash (home logins) can read the plan and tick their own items
create or replace function public.can_read(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when public.my_staff() is null then true else
    p like 'co/ccf/jobs/%' or p like 'co/ccf/drives/%' or p like 'co/ccf/cfg/%'
    or p like 'co/ccf/pay/' || public.my_staff() || '/%'
    or p like 'co/ccf/chat/all~%' or p like 'co/ccf/chat/job~%'
    or (p like 'co/ccf/chat/dm~%' and p like '%~' || public.my_staff() || '~%')
    or p like 'co/ccf/presence/%'
    or p like 'co/gd/plan/%' or p like 'co/gd/plantick/%' end;
$$;
create or replace function public.can_write(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when public.my_staff() is null then true else
    p like 'co/ccf/jobs/%' or p like 'co/ccf/drives/%'
    or p like 'co/ccf/chat/all~%' or p like 'co/ccf/chat/job~%'
    or (p like 'co/ccf/chat/dm~%' and p like '%~' || public.my_staff() || '~%')
    or p like 'co/ccf/presence/' || public.my_staff() || '~%'
    or p like 'co/gd/plantick/%' end;
$$;
