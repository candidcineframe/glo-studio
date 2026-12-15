-- GLO Studio · roster saves one change at a time (15 Dec 2026, Claude)
-- Why: the roster was saved as one whole-month block from each screen. A screen left open with an old copy,
-- or an old offline queue, put old leave back over newer changes (Anusha's December edits were lost this way).
-- Now:
--   * roster_change() adds or removes ONE person's leave on ONE day, on the server, on the newest copy.
--   * roster_flag() sets only the approved / approved-by fields.
--   * roster_guard trigger: any other save to co/gd/roster/* (old app versions, whole-doc upserts, plain SQL)
--     keeps the roster as it was and writes "blocked roster overwrite" to the activity log for the owner.
-- AI tools / developers: change the roster ONLY through these functions, never with update docs set data=...

create or replace function public.roster_change(p_month text, p_sid text, p_day text, p_on boolean, p_note text default null)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare pth text := 'co/gd/roster/' || p_month; d jsonb; arr jsonb; k text := p_sid || '~' || p_day;
begin
  if p_month !~ '^\d{4}-\d{2}$' or p_day !~ '^\d{4}-\d{2}-\d{2}$' or left(p_day, 7) <> p_month or p_sid !~ '^[A-Za-z0-9_-]+$' then
    raise exception 'roster_change: bad input';
  end if;
  perform set_config('glo.roster_rpc', 'on', true);
  insert into docs(path, coll, data, updated_at) values (pth, 'co/gd/roster', '{"leave":{},"leaveNotes":{},"approved":false}', now())
    on conflict (path) do nothing;
  select data into d from docs where path = pth for update;
  if d is null then raise exception 'roster_change: not allowed'; end if;
  if jsonb_typeof(d -> 'leave') is distinct from 'object' then d := d || '{"leave":{}}'; end if;
  if jsonb_typeof(d -> 'leaveNotes') is distinct from 'object' then d := d || '{"leaveNotes":{}}'; end if;
  arr := coalesce(d -> 'leave' -> p_sid, '[]');
  if p_on then
    select coalesce(jsonb_agg(x order by x), '[]') into arr from (select distinct x from jsonb_array_elements_text(arr || to_jsonb(p_day)) x) t;
  else
    select coalesce(jsonb_agg(x order by x), '[]') into arr from jsonb_array_elements_text(arr) x where x <> p_day;
  end if;
  d := jsonb_set(d, array['leave', p_sid], arr);
  if p_on and coalesce(trim(p_note), '') <> '' then d := jsonb_set(d, array['leaveNotes', k], to_jsonb(trim(p_note)));
  elsif not p_on then d := d #- array['leaveNotes', k];
  end if;
  update docs set data = d, updated_at = now() where path = pth;
  return d;
end $$;

create or replace function public.roster_flag(p_month text, p_approved boolean, p_by text default null)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare pth text := 'co/gd/roster/' || p_month; d jsonb;
begin
  if p_month !~ '^\d{4}-\d{2}$' then raise exception 'roster_flag: bad input'; end if;
  perform set_config('glo.roster_rpc', 'on', true);
  insert into docs(path, coll, data, updated_at) values (pth, 'co/gd/roster', '{"leave":{},"leaveNotes":{},"approved":false}', now())
    on conflict (path) do nothing;
  select data into d from docs where path = pth for update;
  if d is null then raise exception 'roster_flag: not allowed'; end if;
  if p_approved then d := d || jsonb_build_object('approved', true, 'appBy', p_by, 'appTs', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  else d := (d - 'appBy' - 'appTs') || '{"approved":false}';
  end if;
  update docs set data = d, updated_at = now() where path = pth;
  return d;
end $$;

create or replace function public.roster_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('glo.roster_rpc', true), '') <> 'on' and new.data is distinct from old.data then
    begin
      insert into activity_log(ts, co, who, device, action, detail)
      values (now(), 'gd', coalesce(auth.jwt() ->> 'email', current_user), 'server', 'blocked roster overwrite',
              new.path || ' · a whole-month save (old screen or old offline copy) was ignored; the roster was kept as it was');
    exception when others then null;
    end;
    new.data := old.data;
  end if;
  return new;
end $$;

drop trigger if exists docs_roster_guard on public.docs;
create trigger docs_roster_guard before update on public.docs
  for each row when (new.path like 'co/gd/roster/%') execute function public.roster_guard();

grant execute on function public.roster_change(text, text, text, boolean, text) to authenticated;
grant execute on function public.roster_flag(text, boolean, text) to authenticated;
revoke execute on function public.roster_change(text, text, text, boolean, text) from public, anon;
revoke execute on function public.roster_flag(text, boolean, text) from public, anon;
