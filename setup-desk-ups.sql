-- AI Studio at the office Google link: who is asking, and the photos it uploads for a Candid Cine Frame job (26 Dec 2026, test copy only, NOT run on the live database).
-- Run after setup-pin.sql, setup-office-google.sql and the AI Studio project's supabase/desk/setup-desk.sql. Safe to run again.
-- AI Studio has no Supabase sign-in: k = the Mac's key, tok = the login made with the PIN. Only their hashes are in the database (desk_keys, desk_sessions).
-- These functions read the desk_ tables through that project's own functions and change nothing of theirs. Only our server function office-google may call them, never a Mac or a browser.
-- Undo: drop function desk_up_who(text,text), desk_up_job(text,text,text), desk_up_state(text,text), desk_up_save(text,text,text,text,text,jsonb), _desk_up_at(text,text,text,boolean);

-- The person behind a login, in the form of office_who(); {error} = key (this Mac is not accepted), signin (log in again), needs (new PIN or notice first).
-- co and sid are the person's own, not the company they work for today. trial = the key is only for one person and one job.
create or replace function public.desk_up_who(k text, tok text) returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.desk_sessions; m public.desk_keys; p jsonb;
begin
  begin s := public._desk_session(k, tok); m := public._desk_mac(k); exception when insufficient_privilege then return '{"error":"key"}'; end;
  if s.sid is null then return '{"error":"signin"}'; end if;
  if public._desk_needs(s.co, s.sid) is not null then return '{"error":"needs"}'; end if;
  p := public._pin_person(s.co, s.sid);
  return jsonb_build_object('ok', true, 'desk', true, 'co', s.co, 'sid', s.sid, 'name', coalesce(p->>'name', ''), 'owner', s.co = 'gd' and s.sid = 'owner', 'trial', m.only_person is not null);
end $$;

-- The same login at one job: may this person upload its photos now? {error} or {by, d = the job}. p_lock keeps the job still until the save is done.
create or replace function public._desk_up_at(k text, tok text, p_job text, p_lock boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare w jsonb := public.desk_up_who(k, tok); m public.desk_keys; d jsonb; pth text := 'co/ccf/jobs/' || p_job;
begin
  if w ? 'error' then return w; end if; m := public._desk_mac(k);
  if m.only_person is not null and p_job is distinct from m.only_job then return '{"error":"trial"}'; end if;
  if (public._desk_at(public._desk_session(k, tok))).co <> 'ccf' then return '{"error":"company"}'; end if;
  if not coalesce((select data->>'photoUp' = 'true' from public.docs where path = 'co/ccf/cfg/settings'), false) then return '{"error":"off"}'; end if;
  if not (w->>'owner')::boolean and not exists (select 1 from public.office_people where co = w->>'co' and sid = w->>'sid' and uploads) then return '{"error":"rights"}'; end if;
  if p_lock then select data into d from public.docs where path = pth for update; else select data into d from public.docs where path = pth; end if;
  if d is null or d->>'status' = 'cancelled' then return '{"error":"gone"}'; end if;
  return jsonb_build_object('by', case when (w->>'owner')::boolean then 'vasanth' else w->>'sid' end, 'd', d);
end $$;

-- What the server function needs to know of a job; no phone number, no money
create or replace function public.desk_up_job(k text, tok text, p_job text) returns jsonb language plpgsql security definer set search_path = public as $$
declare a jsonb := public._desk_up_at(k, tok, p_job, false); d jsonb := a->'d';
begin
  if a ? 'error' then return a; end if;
  return jsonb_build_object('no', coalesce(d->>'no', ''), 'name', coalesce(nullif(d->>'client', ''), nullif(d->>'title', ''), 'Job'), 'at', coalesce(d->'ups'->>'at', ''), 'up', d->'ups'->'finished');
end $$;

-- For the button and the job cards, without asking Google: is it switched on, may this person, and how far the uploads of the jobs are (unfinished, waiting for Confirm, or from the last 90 days)
create or replace function public.desk_up_state(k text, tok text) returns jsonb language plpgsql security definer set search_path = public as $$
declare w jsonb := public.desk_up_who(k, tok); m public.desk_keys; is_on boolean; may boolean;
begin
  if w ? 'error' then return w; end if; m := public._desk_mac(k);
  is_on := (public._desk_at(public._desk_session(k, tok))).co = 'ccf' and coalesce((select data->>'photoUp' = 'true' from public.docs where path = 'co/ccf/cfg/settings'), false);
  may := (w->>'owner')::boolean or exists (select 1 from public.office_people where co = w->>'co' and sid = w->>'sid' and uploads);
  return jsonb_build_object('on', is_on, 'may', may, 'jobs', case when is_on and may then (select coalesce(jsonb_object_agg(j.id, jsonb_build_object('st', u->>'st', 'n', u->'n', 'by', u->>'by', 'ts', u->>'ts', 'link', u->>'link')), '{}')
    from (select substr(path, 13) id, data->'ups'->'finished' u from public.docs where coll = 'co/ccf/jobs' and coalesce(data->>'status', '') <> 'cancelled') j
    where jsonb_typeof(u) = 'object' and (m.only_person is null or j.id = m.only_job) and (u->>'st' in ('up', 'check') or u->>'ts' > public._desk_iso(now() - interval '90 days'))) else '{}' end);
end $$;

-- Writes job.ups.finished, the same record photo-up.js writes (its form is described there), and nothing else of the job. p_st: 'up' = an upload starts, 'check' = all photos are there, 'bin' = some were taken out again.
-- p_rid = the number AI Studio gives one upload: the same call twice counts once. p_x comes from our server function: what Google answered, never what the Mac says.
create or replace function public.desk_up_save(k text, tok text, p_job text, p_rid text, p_st text, p_x jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare a jsonb := public._desk_up_at(k, tok, p_job, true); d jsonb := a->'d'; u jsonb; r jsonb; lg jsonb; iso text := public._desk_iso(clock_timestamp()); me text := a->>'by';
begin
  if a ? 'error' then return a; end if;
  if p_st = 'bin' then
    u := d->'ups'->'finished'; if u->>'folder' is null or u->>'folder' is distinct from p_x->>'folder' then return '{"error":"gone"}'; end if;
    if me <> 'vasanth' then if u->>'st' = 'ok' then return '{"error":"confirmed"}'; end if; if u->>'by' is distinct from me then return '{"error":"rights"}'; end if; end if;
    lg := case when jsonb_typeof(u->'log') = 'array' then u->'log' else '[]' end || jsonb_build_object('a', 'bin', 'by', me, 'ts', iso, 'n', (p_x->>'took')::int, 'src', 'ai', 'names', left(p_x->>'names', 1000));
    if jsonb_array_length(lg) > 20 then lg := lg - 0; end if;
    r := u || jsonb_build_object('n', (p_x->>'n')::int, 'add', (p_x->>'add')::int, 'log', lg) || case when u ? 'bytes' then jsonb_build_object('bytes', (p_x->>'bytes')::bigint) else '{}' end;
    update public.docs set data = jsonb_set(d, '{ups,finished}', r), updated_at = clock_timestamp() where path = 'co/ccf/jobs/' || p_job;
    insert into public.activity_log(ts, co, who, device, action, detail) values (now(), 'ccf', me, 'server', 'took out job photos',
      'Job ' || coalesce(d->>'no', '') || ' ' || coalesce(nullif(d->>'client', ''), d->>'title', '') || ' · Finished photos · ' || (p_x->>'took') || ' · from AI Studio · ' || left(p_x->>'names', 1000));
    return r;
  end if;
  if coalesce(p_rid, '') !~ '^[0-9A-Za-z-]{8,64}$' or p_st not in ('up', 'check') then return '{"error":"bad"}'; end if;
  u := case when jsonb_typeof(d->'ups'->'finished') = 'object' then d->'ups'->'finished' end;
  lg := case when jsonb_typeof(u->'log') = 'array' then u->'log' else '[]' end;
  if u->>'rid' = p_rid and (u->>'st' = p_st or (p_st = 'check' and u->>'st' = 'ok')) then return u; end if;
  if p_st = 'up' then
    if u->>'rid' = p_rid then return '{"error":"gone"}'; end if;
    -- an upload that was broken off and goes on keeps its first mark, so Take back still finds all of it
    r := jsonb_build_object('st', 'up', 'rid', p_rid, 'folder', p_x->>'folder', 'link', p_x->>'link', 'by', me, 'ts', iso, 'n', (p_x->>'n')::int,
      'add', case when u->>'st' = 'up' then coalesce((u->>'add')::int, 0) else 0 end, 'after', case when u->>'st' = 'up' then coalesce(u->>'after', '') else coalesce(p_x->>'after', '') end)
      || case when u is null then '{}' when u->>'st' = 'up' then case when u ? 'prev' then jsonb_build_object('prev', u->'prev') else '{}' end else jsonb_build_object('prev', u - 'prev') end;
    lg := lg || jsonb_build_object('a', 'up', 'by', me, 'ts', iso, 'src', 'ai');
  else
    if u->>'st' is distinct from 'up' or u->>'rid' is distinct from p_rid then return '{"error":"gone"}'; end if;
    r := u || jsonb_build_object('st', 'check', 'ts', iso, 'n', (p_x->>'n')::int, 'bytes', (p_x->>'bytes')::bigint, 'add', (p_x->>'add')::int);
    lg := lg || jsonb_build_object('a', 'in', 'by', me, 'ts', iso, 'n', (p_x->>'add')::int, 'src', 'ai');
  end if;
  if jsonb_array_length(lg) > 20 then select jsonb_agg(e order by n) into lg from jsonb_array_elements(lg) with ordinality x(e, n) where n > jsonb_array_length(lg) - 20; end if;
  r := r || jsonb_build_object('log', lg);
  update public.docs set data = d || jsonb_build_object('ups', case when jsonb_typeof(d->'ups') = 'object' then d->'ups' else '{}' end || jsonb_build_object('finished', r) || case when p_st = 'up' then jsonb_build_object('at', p_x->>'at') else '{}' end),
    updated_at = clock_timestamp() where path = 'co/ccf/jobs/' || p_job;
  if p_st = 'check' then
    insert into public.activity_log(ts, co, who, device, action, detail) values (now(), 'ccf', me, 'server', 'uploaded job photos',
      'Job ' || coalesce(d->>'no', '') || ' ' || coalesce(nullif(d->>'client', ''), d->>'title', '') || ' · Finished photos · ' || coalesce(p_x->>'add', '0') || ' · from AI Studio');
  end if;
  return r;
end $$;

do $$ declare f text; begin
  foreach f in array array['_desk_up_at(text,text,text,boolean)', 'desk_up_who(text,text)', 'desk_up_job(text,text,text)', 'desk_up_state(text,text)', 'desk_up_save(text,text,text,text,text,jsonb)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
    if f not like '\_%' then execute 'grant execute on function public.' || f || ' to service_role'; end if;
  end loop; end $$;
