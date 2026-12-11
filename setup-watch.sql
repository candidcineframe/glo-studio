-- CCF Shoot × Apple Watch (iPhone Shortcuts), 12 Dec 2026. Safe to run again.
-- Each crew member has a private watch key. A Shortcut on the watch calls shoot_tap(key, action):
--   'next'   = finish the running step (if any) and start the next one
--   'done'   = finish the running step
--   'status' = what's on now and what's next
-- It returns one short sentence, which the watch shows.

create table if not exists public.watch_tokens (
  token      text primary key,
  crew_id    text not null,
  created_at timestamptz not null default now()
);
alter table public.watch_tokens enable row level security;
drop policy if exists "studio reads watch keys" on public.watch_tokens;
create policy "studio reads watch keys" on public.watch_tokens for select to authenticated using (true);
grant select on public.watch_tokens to authenticated;

create or replace function public.watch_make(p_crew text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare t text;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  t := encode(gen_random_bytes(12), 'hex');
  delete from public.watch_tokens where crew_id = p_crew;
  insert into public.watch_tokens(token, crew_id) values (t, p_crew);
  return t;
end $$;
revoke all on function public.watch_make(text) from public;
grant execute on function public.watch_make(text) to authenticated;

create or replace function public.shoot_tap(p_token text, p_action text)
returns text language plpgsql security definer set search_path = public as $$
declare
  cid text; who text; p text; o jsonb; tz text; today text;
  nowms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  run_i int; run_s jsonb; nxt_i int; nxt_s jsonb; fix_s jsonb; nxt2 jsonb; msg text := '';
  late int;
begin
  select crew_id into cid from public.watch_tokens where token = p_token;
  if cid is null then return 'Watch key not recognised. Set it up again in CCF Shoot.'; end if;
  select data->>'name' into who from public.docs where path = 'co/ccf/shoot/crew/' || cid;

  select path, data into p, o from public.docs
   where coll = 'co/ccf/shoot/orders' and data->'crew' ? cid
     and (data->>'date') ~ '^\d{4}-\d{2}-\d{2}$'
     and (data->>'date')::date between (now() at time zone 'Asia/Colombo')::date - 4 and (now() at time zone 'Asia/Colombo')::date + 2
   order by abs((data->>'date')::date - (now() at time zone 'Asia/Colombo')::date) limit 1;
  if p is null then return 'No shoot for you in the next days.'; end if;
  tz := case o->>'place' when 'kl' then 'Asia/Kuala_Lumpur' else 'Asia/Colombo' end;
  today := to_char(now() at time zone tz, 'YYYY-MM-DD');

  -- running step = started, not done; next = not started, not done (today, in time order)
  select (ord - 1)::int, e into run_i, run_s from jsonb_array_elements(coalesce(o->'schedule','[]')) with ordinality t(e, ord)
   where coalesce(e->>'day', o->>'date') = today and e->>'at' is not null and coalesce((e->>'done')::boolean, false) = false
   order by e->>'time' limit 1;
  select (ord - 1)::int, e into nxt_i, nxt_s from jsonb_array_elements(coalesce(o->'schedule','[]')) with ordinality t(e, ord)
   where coalesce(e->>'day', o->>'date') = today and e->>'at' is null and coalesce((e->>'done')::boolean, false) = false
   order by e->>'time' limit 1;

  if p_action in ('next', 'done') then
    if run_i is not null then
      o := jsonb_set(o, array['schedule', run_i::text], run_s || jsonb_build_object('done', true, 'doneAt', nowms, 'doneBy', coalesce(who, cid)));
      msg := '✓ Done: ' || (run_s->>'title') || '. ';
    elsif p_action = 'done' then
      msg := 'Nothing is running. ';
    end if;
    if p_action = 'next' then
      if nxt_i is not null then
        o := jsonb_set(o, array['schedule', nxt_i::text], nxt_s || jsonb_build_object('at', nowms, 'atBy', coalesce(who, cid)));
        late := round(extract(epoch from (now() at time zone tz) - (today || ' ' || (nxt_s->>'time'))::timestamp) / 60);
        msg := msg || '▶ Started: ' || (nxt_s->>'title') ||
               case when late >= 5 then ' (' || late || ' min late)' when late <= -5 then ' (' || -late || ' min early)' else ' (on time)' end || '.';
      else
        msg := msg || 'No more steps today.';
      end if;
    end if;
    update public.docs set data = o, updated_at = now() where path = p;
  end if;

  -- what's next (after any change)
  select e into nxt2 from jsonb_array_elements(coalesce(o->'schedule','[]')) e
   where coalesce(e->>'day', o->>'date') = today and e->>'at' is null and coalesce((e->>'done')::boolean, false) = false
   order by e->>'time' limit 1;
  select e into fix_s from jsonb_array_elements(coalesce(o->'schedule','[]')) e
   where coalesce(e->>'day', o->>'date') = today and coalesce((e->>'lock')::boolean, false) and coalesce((e->>'done')::boolean, false) = false
   order by e->>'time' limit 1;
  if p_action = 'status' then
    select e into run_s from jsonb_array_elements(coalesce(o->'schedule','[]')) e
     where coalesce(e->>'day', o->>'date') = today and e->>'at' is not null and coalesce((e->>'done')::boolean, false) = false
     order by e->>'time' limit 1;
    msg := case when run_s is not null then 'Now: ' || (run_s->>'title') || ' (since ' ||
              to_char(to_timestamp((run_s->>'at')::bigint / 1000.0) at time zone tz, 'FMHH12:MI') || '). ' else 'Nothing running. ' end;
  end if;
  if nxt2 is not null then msg := msg || ' Next: ' || (nxt2->>'title') || ' at ' || (nxt2->>'time') || '.'; end if;
  if fix_s is not null and (nxt2 is null or fix_s->>'title' <> nxt2->>'title') then msg := msg || ' 🔒 ' || (fix_s->>'title') || ' ' || (fix_s->>'time') || '.'; end if;
  return trim(msg);
end $$;
revoke all on function public.shoot_tap(text, text) from public;
grant execute on function public.shoot_tap(text, text) to anon, authenticated;
