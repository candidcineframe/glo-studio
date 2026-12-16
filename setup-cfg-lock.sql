-- Settings lock (16 Dec 2026). Applied in Supabase (migrations cfg_lock_base_ver_column + cfg_lock_guard).
-- Every save of a settings doc co/<co>/cfg/* (price list, stock items, suppliers, staff, settings…) must send base_ver =
-- the server updated_at the device started from. If the doc changed since (or base_ver is missing, i.e. an old app or an
-- old offline copy), the save is refused with SQLSTATE GL409 and the server copy stays. The app (Store.writeCfg in app.js)
-- then fetches the latest copy, re-applies only its own changes (merge3) and saves again.
-- Saves from the SQL editor / Claude (no app login, auth.role() empty) are not checked.
alter table public.docs add column if not exists base_ver timestamptz;

create or replace function public.cfg_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare v_who text := coalesce(auth.jwt() ->> 'email', current_user);
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') then
    new.base_ver := null; return new;
  end if;
  if new.base_ver is null then
    -- old app version or old offline copy: keep the server copy (no error, so the log entry is kept), log once per 10 min
    if new.data is distinct from old.data then
      begin
        if not exists (select 1 from activity_log a where a.action = 'blocked' and a.who = v_who
                         and a.detail like new.path || '%' and a.ts > now() - interval '10 minutes') then
          insert into activity_log(ts, co, who, device, action, detail)
          values (now(), split_part(new.path, '/', 2), v_who, 'server', 'blocked',
                  new.path || ' · an old copy of these settings (old app version or old offline save) tried to save over the newer one. The server kept the newer copy; the device will reload the new app.');
        end if;
      exception when others then null;
      end;
    end if;
    new.data := old.data; new.updated_at := old.updated_at; return new;
  end if;
  if new.base_ver < old.updated_at and new.data is distinct from old.data then
    -- the app started from an older version: refuse; the app fetches the latest copy and merges its own change
    raise exception using errcode = 'GL409', message = 'stale settings copy: ' || new.path;
  end if;
  new.base_ver := null;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists docs_cfg_guard on public.docs;
create trigger docs_cfg_guard before update on public.docs
  for each row when (new.path ~ '^co/[^/]+/cfg/') execute function public.cfg_guard();
