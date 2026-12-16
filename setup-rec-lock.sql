-- Record lock (16 Dec 2026). Bills, payments, cash, cash outs, stock moves, supplier bills, refunds, advances (GLO) and
-- CCF jobs, money, expenses, pay: a save sends base_ver = the server updated_at this device last saw for that record.
-- If the record changed on the server since (base_ver differs from updated_at) and the data differs, the save is refused
-- with SQLSTATE GL409; the app (Store.writeRec in app.js) fetches the newest copy, keeps both changes (merge3) and saves again.
-- Saves with no base_ver (new records, older app versions, SQL editor / Claude) are let through as before, so no bill is lost.
create or replace function public.rec_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.base_ver is null or coalesce(auth.role(), '') not in ('authenticated', 'anon') then
    new.base_ver := null; return new;
  end if;
  if new.base_ver is distinct from old.updated_at and new.data is distinct from old.data then
    raise exception using errcode = 'GL409', message = 'stale record copy: ' || new.path;
  end if;
  new.base_ver := null;
  new.updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists docs_rec_guard on public.docs;
create trigger docs_rec_guard before update on public.docs
  for each row when (new.path ~ '^co/[^/]+/(orders|payments|cash|cashouts|moves|expenses|refunds|advances|jobs|money|exp|pay/[^/]+)/')
  execute function public.rec_guard();
