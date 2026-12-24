-- Money records (25 Dec 2026, owner's playbook R3, R4, R8). Needs setup-pin.sql, setup-read-limits.sql and setup-rec-lock.sql first.
-- Run it in the Supabase SQL editor (empty the box first). Safe to run again. It changes and deletes none of your records.
--  1. money_log: every change of a money record with who, when, the old and the new values. Only the owner can read it. Nobody can
--     change or clear it from the app, and it is kept for good (activity_log is still cleared after 30 days).
--  2. A paid supplier bill, and a payment that covers bills, is locked: only the owner can change its amount, supplier, dates and so on.
--     The owner opens one with Unlock (data.open); the next change by somebody else locks it again. Files and notes can always be added.
--  3. A bill that a payment or a bank line points to can't be deleted, by anybody, until that link is taken off.
-- The SQL editor and Claude (no app sign-in) are not held back by 2 and 3, but 1 records them too, as "system".
-- A refused save has code 42501 and a message that starts with GLO-LOCK or GLO-LINK (money-log.js shows it; it is not kept for later).

create table if not exists public.money_log (
  id bigint generated always as identity primary key,
  ts timestamptz not null default clock_timestamp(),
  co text, coll text not null, rec text not null, act text not null check (act in ('add','edit','delete')),
  who text not null default '', label text not null default '', old jsonb, new jsonb);
create index if not exists money_log_ts on public.money_log (ts desc);
create index if not exists money_log_rec on public.money_log (coll, rec);
alter table public.money_log enable row level security;
revoke all on public.money_log from public, anon, authenticated;
grant select on public.money_log to authenticated;
drop policy if exists "owner reads money log" on public.money_log;
create policy "owner reads money log" on public.money_log for select to authenticated
  using (split_part((select public.pin_who()), '|', 1) = 'owner');

-- which records are money records
create or replace function public._is_money(c text) returns boolean language sql immutable as $$
  select c ~ '^co/gd/(orders|expenses|payments|cash|cashouts|refunds|advances|bank|cheques|payroll|fines|assets)$'
      or c ~ '^co/ccf/(money|exp|aus|payroll|pay/[^/]+)$' $$;

create or replace function public.money_note() returns trigger
language plpgsql security definer set search_path = public as $$
declare o jsonb := case when tg_op <> 'INSERT' then old.data end; n jsonb := case when tg_op <> 'DELETE' then new.data end;
  r public.docs := case when tg_op = 'DELETE' then old else new end; d jsonb; a jsonb; b jsonb; w text;
begin
  if tg_op = 'INSERT' and r.coll in ('co/gd/orders', 'co/gd/bank') then return null; end if;   -- the record itself shows who added it
  d := coalesce(n, o);
  if tg_op = 'UPDATE' then
    if o is not distinct from n then return null; end if;
    select jsonb_object_agg(k, o->k) filter (where o ? k), jsonb_object_agg(k, n->k) filter (where n ? k) into a, b
      from (select jsonb_object_keys(o) k union select jsonb_object_keys(n)) x
      where o->k is distinct from n->k
        and case when r.coll = 'co/gd/orders' then k in ('total','sub','disc','vch','pays') or (k = 'status' and 'cancelled' in (o->>'status', n->>'status'))
                 else k not in ('log','readTs','rcpt','chk','dchk','ts') end;
    if a is null and b is null then return null; end if;
  elsif tg_op = 'DELETE' then a := o;
  else select jsonb_object_agg(k, v) into b from jsonb_each(n) e(k, v) where k in ('amt','total','counted','status','sup','date','type','from','method','cost','net');
  end if;
  w := case when coalesce(auth.role(), '') in ('authenticated','anon') then public.pin_who() else 'system|' end;
  insert into public.money_log (co, coll, rec, act, who, label, old, new)
    values (split_part(r.path,'/',2), r.coll, regexp_replace(r.path, '^.*/', ''),
      case tg_op when 'INSERT' then 'add' when 'UPDATE' then 'edit' else 'delete' end, coalesce(w, ''),
      left(coalesce(nullif(d->>'no',''), nullif(d->>'invNo',''), nullif(d->>'name',''), nullif(d->>'desc',''), nullif(d->>'purpose',''), nullif(d->>'cat',''), nullif(d->>'note',''), nullif(d->>'date',''), ''), 120), a, b);
  return null;
end $$;

-- is this record locked?
create or replace function public._money_locked(c text, d jsonb) returns boolean language sql immutable as $$
  select coalesce(case when d ? 'open' and d->>'open' is not null then false
    when c = 'co/gd/expenses' then d->>'status' = 'paid' or coalesce(d->>'payId','') <> '' or coalesce(d->>'bankLine','') <> ''
    when c = 'co/gd/payments' then case when jsonb_typeof(d->'bills') = 'array' then jsonb_array_length(d->'bills') > 0 else false end end, false) $$;

create or replace function public.money_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare own boolean; id text; ch boolean;
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') then
    if tg_op = 'DELETE' then return old; end if; return new;
  end if;
  own := split_part(coalesce(public.pin_who(), ''), '|', 1) = 'owner';
  if tg_op = 'INSERT' then
    if not own and new.data ? 'open' and not exists (select 1 from public.docs where path = new.path) then new.data := new.data - 'open'; end if;
    return new;
  end if;
  id := regexp_replace(old.path, '^.*/', '');
  if tg_op = 'DELETE' then
    if old.coll = 'co/gd/expenses' and (exists (select 1 from public.docs where coll = 'co/gd/payments' and data->'bills' ? id)
        or exists (select 1 from public.docs where coll = 'co/gd/bank' and data->'exps' ? id)
        or exists (select 1 from public.docs where path = 'co/gd/bank/' || coalesce(old.data->>'bankLine', '-'))) then
      raise exception using errcode = '42501', message = 'GLO-LINK: a payment or a bank line belongs to this bill. Take that off first.';
    end if;
    if old.coll = 'co/gd/payments' and exists (select 1 from public.docs where coll = 'co/gd/expenses' and data->>'payId' = id) then
      raise exception using errcode = '42501', message = 'GLO-LINK: this payment still covers bills. Take the payment back from its own window.';
    end if;
    if not own and public._money_locked(old.coll, old.data) then
      raise exception using errcode = '42501', message = 'GLO-LOCK: paid, so it is locked. Only the owner can delete it.';
    end if;
    return old;
  end if;
  if own then return new; end if;
  if new.data->'open' is distinct from old.data->'open' and new.data ? 'open' then
    raise exception using errcode = '42501', message = 'GLO-LOCK: only the owner can unlock it.';
  end if;
  -- a value that was empty may be filled in (a receipt number, a bank line); one that is there may not be changed
  select exists (select 1 from unnest(array['amt','sup','company','paidBy','date','invNo','cat','status','from','payId','bankLine','bills','method','ref']) k
    where coalesce(old.data->>k, '') not in ('', '[]') and old.data->>k is distinct from new.data->>k) into ch;
  if ch and public._money_locked(old.coll, old.data) then
    raise exception using errcode = '42501', message = 'GLO-LOCK: paid, so it is locked. Only the owner can change it.';
  end if;
  if ch then new.data := new.data - 'open'; end if;
  return new;
end $$;

revoke all on function public.money_note(), public.money_guard(), public._money_locked(text, jsonb), public._is_money(text) from public, anon, authenticated;
grant execute on function public._is_money(text) to authenticated;   -- worked out in the trigger condition, as the person who saves

drop trigger if exists docs_money_note on public.docs;
create trigger docs_money_note after insert or update on public.docs for each row when (public._is_money(new.coll)) execute function public.money_note();
drop trigger if exists docs_money_note_del on public.docs;
create trigger docs_money_note_del after delete on public.docs for each row when (public._is_money(old.coll)) execute function public.money_note();
-- the name sorts after docs_rec_guard: a save made from an old copy is merged first, then judged here
drop trigger if exists docs_rec_lock on public.docs;
create trigger docs_rec_lock before insert or update on public.docs for each row when (new.coll in ('co/gd/expenses','co/gd/payments')) execute function public.money_guard();
drop trigger if exists docs_rec_lock_del on public.docs;
create trigger docs_rec_lock_del before delete on public.docs for each row when (old.coll in ('co/gd/expenses','co/gd/payments')) execute function public.money_guard();

select (select count(*) from pg_trigger where tgname in ('docs_money_note','docs_money_note_del','docs_rec_lock','docs_rec_lock_del')) || ' of 4 parts are on' as money_records;

/* undo: drop trigger docs_money_note on public.docs; drop trigger docs_money_note_del on public.docs;
drop trigger docs_rec_lock on public.docs; drop trigger docs_rec_lock_del on public.docs; */
