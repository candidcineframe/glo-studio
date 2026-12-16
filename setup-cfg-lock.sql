-- Settings lock (16 Dec 2026). Applied in Supabase (migrations cfg_lock_base_ver_column + cfg_lock_guard).
-- Every save of a settings doc co/<co>/cfg/* (price list, stock items, suppliers, staff, settings…) must send base_ver =
-- the server updated_at the device started from. If the doc changed since (or base_ver is missing, i.e. an old app or an
-- old offline copy), the save is refused with SQLSTATE GL409 and the server copy stays. The app (Store.writeCfg in app.js)
-- then fetches the latest copy, re-applies only its own changes (merge3) and saves again.
-- Saves from the SQL editor / Claude (no app login, auth.role() empty) are not checked.
alter table public.docs add column if not exists base_ver timestamptz;

create or replace function public.cfg_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare who text := coalesce(auth.jwt() ->> 'email', current_user);
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') then
    new.base_ver := null; return new;
  end if;
  if new.base_ver is null or new.base_ver < old.updated_at then
    if new.data is distinct from old.data then
      begin
        if not exists (select 1 from activity_log where action = 'blocked' and who = cfg_guard.who
                         and detail like new.path || '%' and ts > now() - interval '10 minutes') then
          insert into activity_log(ts, co, who, device, action, detail)
          values (now(), split_part(new.path, '/', 2), who, 'server', 'blocked',
                  new.path || ' · an old copy of these settings tried to save over the newer one. The server kept the newer copy'
                  || case when new.base_ver is null then ' (old app version or old offline copy; it will reload).' else '; the app merged the change.' end);
        end if;
      exception when others then null;
      end;
      raise exception using errcode = 'GL409', message = 'stale settings copy: ' || new.path;
    end if;
  end if;
  new.base_ver := null;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists docs_cfg_guard on public.docs;
create trigger docs_cfg_guard before update on public.docs
  for each row when (new.path ~ '^co/[^/]+/cfg/') execute function public.cfg_guard();
