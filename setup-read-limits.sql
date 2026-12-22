-- What the shared studio sign-in can read (playbook rule R25/R24 follow-up). Needs setup-pin.sql first.
-- Every studio device uses the same sign-in, so the server looks at who typed their PIN on that device (pin_sessions).
--   owner     everything            (owner email, or the owner's PIN)
--   manager   money, bank, salary, staff files; private messages only their own   (accounts staff)
--   staff     the counter and job records as before; from the private records only what is their own
--   nobody    the login screen and the records everyone shares, nothing private
-- Crew home sign-ins (restricted_users) stay exactly as they were.
-- Put the matching app version live FIRST, then run this in a quiet time. Safe to run twice.
-- Undo: run the four "old rules" policies at the end of this file.

-- The role that counts is kept next to the PIN. The staff list can't be trusted for it: any studio device can save the list.
alter table public.staff_pins add column if not exists level text;

create or replace function public._pin_level(p_co text, p_sid text) returns text
language sql stable security definer set search_path = public as $$
  select case when p_co <> 'gd' then 'staff' else case public._pin_person('gd', p_sid)->>'role'
    when 'owner' then case when p_sid = 'owner' then 'owner' else 'staff' end
    when 'accountant' then 'manager' else 'staff' end end $$;

update public.staff_pins set level = public._pin_level(co, sid) where level is null;

-- Levels follow the staff list only when the owner (or the database admin) saves it.
create or replace function public.pin_level_sync() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public._pin_is_owner() then
    update public.staff_pins set level = public._pin_level(co, sid)
    where co = 'gd' and level is distinct from public._pin_level(co, sid);
  end if;
  return null;
end $$;
drop trigger if exists docs_pin_level on public.docs;
create trigger docs_pin_level after insert or update on public.docs
for each row when (new.path = 'co/gd/cfg/staff') execute function public.pin_level_sync();

-- a new person's PIN is always set by the owner, so their level can be taken from the list then
create or replace function public.pin_level_new() returns trigger
language plpgsql security definer set search_path = public as $$
begin new.level := coalesce(new.level, public._pin_level(new.co, new.sid)); return new; end $$;
drop trigger if exists staff_pins_level on public.staff_pins;
create trigger staff_pins_level before insert on public.staff_pins for each row execute function public.pin_level_new();

-- 'level|person' for this device, '' when nobody has signed in with a PIN
create or replace function public.pin_who() returns text
language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null then ''
    when public.my_staff() is not null then 'crew|' || public.my_staff()
    when lower(coalesce(auth.jwt()->>'email','')) = 'vasanthan@msn.com' then 'owner|vasanth'
    else coalesce((select coalesce(p.level, 'staff') || '|' || case when p.co = 'gd' and p.sid = 'owner' then 'vasanth' else p.sid end
      from public.pin_sessions s join public.staff_pins p on p.co = s.co and p.sid = s.sid
      where s.session_id = auth.jwt()->>'session_id' and not p.must_change
        and public._pin_person(s.co, s.sid) is not null), '') end $$;

create or replace function public._is_private(p text) returns boolean
language sql immutable as $$
  select p ~ '^(backup/|co/ccf/(chat/dm~|pay/|payroll/|exp/|aus/|ownerq/)|co/gd/((voice|fines|advances|ownerq|payments|bank|bankstmts|payroll|cheques|assets|inbox|ownerdocs|owner|hrdraft|intercompany|backup)/|cfg/(hr|reviewBonus|reviewInsights|staffpay)$)|co/ccf/cfg/teambank$)' $$;

-- w = pin_who()
create or replace function public._can_see(p text, d jsonb, w text) returns boolean
language sql immutable as $$
  select coalesce(case
    when p = 'co/ccf/cfg/teambank' then split_part(w,'|',1) in ('owner','manager')
    when split_part(w,'|',1) in ('owner','crew') then true
    when split_part(w,'|',2) = '' then false
    when p like 'co/ccf/chat/dm~%' then split_part(w,'|',2) in (split_part(split_part(p,'/',4),'~',2), split_part(split_part(p,'/',4),'~',3))
    when p like 'co/ccf/pay/%' then split_part(w,'|',1) = 'manager' or split_part(p,'/',4) = split_part(w,'|',2)
    when p like 'co/gd/voice/%' then d->>'by' = split_part(w,'|',2)
    when p ~ '^co/gd/(fines|advances)/' then split_part(w,'|',1) = 'manager' or d->>'sid' = split_part(w,'|',2)
    when p ~ '^co/(gd|ccf)/ownerq/' then split_part(w,'|',1) = 'manager' or d->>'by' = split_part(w,'|',2)
    when p ~ '^(backup/|co/gd/(ownerdocs|owner|hrdraft|intercompany|backup)/)' then false
    else split_part(w,'|',1) = 'manager' end, false) $$;

-- is this uploaded file a receipt, statement, cheque or similar that only the owner and accounts may open?
create or replace function public._file_private(n text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.docs where coll in ('co/gd/payments','co/gd/bankstmts','co/gd/cheques','co/gd/assets','co/gd/inbox','co/gd/ownerdocs')
      and data->'files' @> jsonb_build_array(jsonb_build_object('ref', 'sb:' || n)))
    and not exists (select 1 from public.docs where coll = 'co/gd/expenses'
      and data->'files' @> jsonb_build_array(jsonb_build_object('ref', 'sb:' || n))) $$;

revoke all on function public._pin_level(text, text), public.pin_level_sync(), public.pin_level_new(), public.pin_who(),
  public._is_private(text), public._can_see(text, jsonb, text), public._file_private(text) from public, anon, authenticated;
grant execute on function public.pin_who(), public._is_private(text), public._can_see(text, jsonb, text), public._file_private(text) to authenticated;

-- the rules. (select pin_who()) is worked out once per request, not once per record.
drop policy if exists "read allowed" on public.docs;
create policy "read allowed" on public.docs for select to authenticated
  using (public.can_read(path) and (not public._is_private(path) or public._can_see(path, data, (select public.pin_who()))));
drop policy if exists "insert allowed" on public.docs;
create policy "insert allowed" on public.docs for insert to authenticated
  with check (public.can_write(path) and (not public._is_private(path) or path ~ '^co/gd/(voice|fines)/'
    or public._can_see(path, data, (select public.pin_who()))));
drop policy if exists "update allowed" on public.docs;
create policy "update allowed" on public.docs for update to authenticated
  using (public.can_write(path) and (not public._is_private(path) or public._can_see(path, data, (select public.pin_who()))))
  with check (public.can_write(path) and (not public._is_private(path) or public._can_see(path, data, (select public.pin_who()))));
drop policy if exists "delete allowed" on public.docs;
create policy "delete allowed" on public.docs for delete to authenticated
  using (public.can_write(path) and (not public._is_private(path) or public._can_see(path, data, (select public.pin_who()))));

drop policy if exists "signed-in read files" on storage.objects;
create policy "signed-in read files" on storage.objects for select to authenticated
  using (bucket_id = 'files' and public.my_staff() is null
    and ((select public.pin_who()) ~ '^(owner|manager)[|]' or not public._file_private(name)));

/* old rules (undo):
drop policy "read allowed" on public.docs;   create policy "read allowed" on public.docs for select to authenticated using (can_read(path));
drop policy "insert allowed" on public.docs; create policy "insert allowed" on public.docs for insert to authenticated with check (can_write(path));
drop policy "update allowed" on public.docs; create policy "update allowed" on public.docs for update to authenticated using (can_write(path)) with check (can_write(path));
drop policy "delete allowed" on public.docs; create policy "delete allowed" on public.docs for delete to authenticated using (can_write(path));
drop policy "signed-in read files" on storage.objects; create policy "signed-in read files" on storage.objects for select to authenticated using (bucket_id = 'files' and my_staff() is null);
*/
