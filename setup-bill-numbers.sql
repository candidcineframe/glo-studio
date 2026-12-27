-- Two GLO DIGITAL bills can never get the same number (27 Dec 2026, after GD-0874 was given twice).
-- The app still chooses the number, so billing works without internet. If another bill already has it when the new bill arrives, the new one gets the next free number,
-- keeps the first one as "wasNo", and the app takes the new number over. Bills that exist are not changed by this script. Online store bills (OG-) number themselves.
-- Can be run again safely. Undo: drop trigger docs_bill_no on public.docs; drop trigger docs_bill_no_keep on public.docs; drop function public.bill_no_guard();
create or replace function public.bill_no_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare p text := new.data->>'series'; n bigint;
begin
  if tg_op = 'UPDATE' then      -- a change made before that computer knew the new number does not bring the old one back
    new.data := new.data || jsonb_build_object('no', old.data->'no', 'seq', old.data->'seq', 'wasNo', old.data->'wasNo');
    return new;
  end if;
  if exists (select 1 from docs where path = new.path) then return new; end if;      -- a change to a bill that is already here
  perform pg_advisory_xact_lock(hashtext('bill number ' || p));                      -- one new bill after the other
  if not exists (select 1 from docs where coll = new.coll and data->>'series' = p and data->>'no' = new.data->>'no' and path <> new.path) then return new; end if;
  select greatest(coalesce(max((data->>'seq')::numeric), 0),
      coalesce((select case when jsonb_typeof(data->'seqFloor'->p) = 'number' then (data->'seqFloor'->>p)::numeric end from docs where path = 'co/gd/cfg/settings'), 0))::bigint + 1
    into n from docs where coll = new.coll and data->>'series' = p and data->>'seq' ~ '^\d{1,9}$';
  new.data := new.data || jsonb_build_object('no', p || case when n < 1000 then lpad(n::text, 4, '0') else n::text end, 'seq', n, 'wasNo', new.data->>'no');
  return new;
end $$;
revoke all on function public.bill_no_guard() from public, anon, authenticated;
drop trigger if exists docs_bill_no on public.docs;
create trigger docs_bill_no before insert on public.docs for each row
  when (new.coll = 'co/gd/orders' and coalesce(new.data->>'series', '') not in ('', 'OG-')) execute function public.bill_no_guard();
drop trigger if exists docs_bill_no_keep on public.docs;
create trigger docs_bill_no_keep before update on public.docs for each row
  when (new.coll = 'co/gd/orders' and old.data ? 'wasNo' and new.data->>'no' is not distinct from old.data->>'wasNo') execute function public.bill_no_guard();
