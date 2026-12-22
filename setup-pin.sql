-- Staff PINs on the server (playbook rule R25). Run in a quiet time, just before the matching app version goes live.
-- PINs move out of co/gd/cfg/staff and co/ccf/cfg/team (readable by every signed-in device) into staff_pins as a salted
-- hash that no browser can read. The app asks pin_check(); 5 wrong tries lock that person for 15 minutes.
-- Undo: drop trigger docs_pin_strip, go back to the older app version, and the owner types new PINs in Settings → Staff
-- (hashes can't be turned back into PINs).
create table if not exists public.staff_pins (
  co text not null, sid text not null, pin_hash text not null,
  must_change boolean not null default true,      -- true = the person must choose a new PIN at the next sign-in
  fails int not null default 0, locked_until timestamptz, updated_at timestamptz not null default now(),
  primary key (co, sid));
alter table public.staff_pins enable row level security;
revoke all on public.staff_pins from anon, authenticated;

-- Who is signed in with a PIN on which device session (one row per device sign-in).
create table if not exists public.pin_sessions (
  session_id text primary key, co text not null, sid text not null, role text, at timestamptz not null default now());
alter table public.pin_sessions enable row level security;
revoke all on public.pin_sessions from anon, authenticated;

-- What stays in the staff lists instead of the PIN. Longer than the 8 numbers the old app lets people type,
-- so an old copy of the app can never accept it (an empty value would let anyone in there).
create or replace function public._pin_mark() returns text language sql immutable set search_path = public as
$$ select 'checked-on-server'::text $$;

create or replace function public._pin_strip(d jsonb, all_rows boolean) returns jsonb
language sql immutable set search_path = public as $$
  select case when jsonb_typeof(d->'list') <> 'array' or d->'list' is null then d else jsonb_set(d, '{list}', coalesce((
    select jsonb_agg(case when jsonb_typeof(o) = 'object' and (all_rows or coalesce(o->>'pin','') <> '')
                          then o || jsonb_build_object('pin', public._pin_mark()) else o end order by n)
    from jsonb_array_elements(d->'list') with ordinality x(o, n)), '[]'::jsonb)) end $$;

create or replace function public.pin_strip_guard() returns trigger language plpgsql set search_path = public as $$
begin
  new.data := public._pin_strip(new.data, new.path like '%co/gd/cfg/staff');
  return new;
end $$;

-- the person's row in the staff list, or null when unknown or switched off
create or replace function public._pin_person(p_co text, p_sid text) returns jsonb
language sql stable security definer set search_path = public as $$
  select o from public.docs d, jsonb_array_elements(d.data->'list') o
  where d.path = case p_co when 'gd' then 'co/gd/cfg/staff' when 'ccf' then 'co/ccf/cfg/team' end
    and o->>'id' = p_sid and coalesce((o->>'active')::boolean, true) limit 1 $$;

-- 'ok' | 'wrong' | 'locked' | 'none'. Never raises on a wrong PIN, so the count of wrong tries is kept.
create or replace function public._pin_try(p_co text, p_sid text, p_pin text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare r public.staff_pins;
begin
  if public._pin_person(p_co, p_sid) is null then return 'none'; end if;
  select * into r from public.staff_pins where co = p_co and sid = p_sid for update;
  if not found then return 'none'; end if;
  if r.locked_until > now() then return 'locked'; end if;
  if r.pin_hash <> crypt(coalesce(p_pin, ''), r.pin_hash) then
    if r.fails + 1 >= 5 then
      update public.staff_pins set fails = 0, locked_until = now() + interval '15 minutes' where co = p_co and sid = p_sid;
      insert into public.activity_log(ts, co, who, device, action, detail)
      values (now(), p_co, p_sid, 'server', 'blocked', p_sid || ' · 5 wrong PINs, locked for 15 minutes');
      return 'locked';
    end if;
    update public.staff_pins set fails = fails + 1 where co = p_co and sid = p_sid;
    return 'wrong';
  end if;
  update public.staff_pins set fails = 0, locked_until = null where co = p_co and sid = p_sid;
  return 'ok';
end $$;

create or replace function public._pin_is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and public.my_staff() is null and (
    lower(coalesce(auth.jwt()->>'email','')) = 'vasanthan@msn.com'
    or exists (select 1 from public.pin_sessions s join public.staff_pins p on p.co = s.co and p.sid = s.sid
               where s.session_id = auth.jwt()->>'session_id' and s.co = 'gd' and s.sid = 'owner'
                 and s.at > now() - interval '18 hours' and not p.must_change)) $$;

-- p_login true = this person is now using this device. Crew home sign-ins can only check their own PIN.
create or replace function public.pin_check(p_co text, p_sid text, p_pin text, p_login boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v text; me text := public.my_staff();
begin
  if auth.uid() is null or (me is not null and (p_co <> 'ccf' or p_sid <> me)) then
    return jsonb_build_object('ok', false, 'error', 'not allowed'); end if;
  v := public._pin_try(p_co, p_sid, p_pin);
  if v <> 'ok' then return jsonb_build_object('ok', false, 'error', v); end if;
  if p_login and auth.jwt()->>'session_id' is not null then
    insert into public.pin_sessions(session_id, co, sid, role, at)
    values (auth.jwt()->>'session_id', p_co, p_sid, public._pin_person(p_co, p_sid)->>'role', now())
    on conflict (session_id) do update set co = excluded.co, sid = excluded.sid, role = excluded.role, at = now();
  end if;
  return jsonb_build_object('ok', true, 'must_change',
    (select must_change from public.staff_pins where co = p_co and sid = p_sid));
end $$;

create or replace function public.pin_end() returns void
language sql security definer set search_path = public as $$
  delete from public.pin_sessions where session_id = auth.jwt()->>'session_id' $$;

-- Own PIN: the old PIN is needed. The owner can set anyone's PIN without it; that person then picks a new one.
create or replace function public.pin_set(p_co text, p_sid text, p_old text, p_new text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text; me text := public.my_staff(); own boolean := public._pin_is_owner(); reset boolean := false; h text;
begin
  if auth.uid() is null or (me is not null and (p_co <> 'ccf' or p_sid <> me)) then
    return jsonb_build_object('ok', false, 'error', 'not allowed'); end if;
  if coalesce(p_new, '') !~ '^[0-9]{4,8}$' then return jsonb_build_object('ok', false, 'error', 'format'); end if;
  if public._pin_person(p_co, p_sid) is null then return jsonb_build_object('ok', false, 'error', 'none'); end if;
  if p_old is null then
    if not own then return jsonb_build_object('ok', false, 'error', 'not allowed'); end if;
    reset := true;
  else
    v := public._pin_try(p_co, p_sid, p_old);
    if v <> 'ok' then return jsonb_build_object('ok', false, 'error', v); end if;
    select pin_hash into h from public.staff_pins where co = p_co and sid = p_sid;
    if h = crypt(p_new, h) then return jsonb_build_object('ok', false, 'error', 'same'); end if;
  end if;
  insert into public.staff_pins(co, sid, pin_hash, must_change) values (p_co, p_sid, crypt(p_new, gen_salt('bf')), reset)
  on conflict (co, sid) do update set pin_hash = excluded.pin_hash, must_change = excluded.must_change,
    fails = 0, locked_until = null, updated_at = now();
  insert into public.activity_log(ts, co, who, device, action, detail)
  values (now(), p_co, case when reset then 'owner' else p_sid end, 'server', 'changed PIN', p_sid);
  return jsonb_build_object('ok', true);
end $$;

-- same name and answer as before for the counter program, now with the hash and the lock
create or replace function public.counter_pin_ok(k text, staff_id text, pin text) returns boolean
language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  if not public._counter_ok(k) then raise exception 'counter key not accepted' using errcode = '42501'; end if;
  ok := public._pin_try('gd', staff_id, pin) = 'ok';
  if not ok then perform pg_sleep(1); end if;
  return ok;
end $$;

revoke all on function public._pin_mark(), public._pin_strip(jsonb, boolean), public.pin_strip_guard(), public._pin_person(text, text),
  public._pin_try(text, text, text), public._pin_is_owner(), public.pin_check(text, text, text, boolean), public.pin_end(),
  public.pin_set(text, text, text, text) from public, anon, authenticated;
grant execute on function public.pin_check(text, text, text, boolean), public.pin_end(), public.pin_set(text, text, text, text) to authenticated;
-- the trigger runs as the person saving, so that role needs these two (they only blank PINs)
grant execute on function public._pin_mark(), public._pin_strip(jsonb, boolean) to authenticated, service_role;

-- Move today's PINs, then blank them in the staff lists and in the old backup copies.
insert into public.staff_pins(co, sid, pin_hash)
select x.co, o->>'id', extensions.crypt(o->>'pin', extensions.gen_salt('bf'))
from (values ('gd','co/gd/cfg/staff'), ('ccf','co/ccf/cfg/team')) x(co, path)
join public.docs d on d.path = x.path, jsonb_array_elements(d.data->'list') o
where coalesce(o->>'pin','') <> '' and o->>'pin' <> public._pin_mark()
on conflict (co, sid) do nothing;

drop trigger if exists docs_pin_strip on public.docs;
create trigger docs_pin_strip before insert or update on public.docs
for each row when (new.path ~ 'co/(gd/cfg/staff|ccf/cfg/team)$') execute function public.pin_strip_guard();
update public.docs set data = data, updated_at = now() where path ~ 'co/(gd/cfg/staff|ccf/cfg/team)$';
