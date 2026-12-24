-- One clock-in for every staff app: the GLO Photo app and AI Studio (and the Management app later, if wanted).
-- Needs setup-pin.sql, setup-read-limits.sql and setup-att-time.sql. Adds functions only, changes no table or rule.
-- Safe to run twice. Undo: drop function public.staff_clock(text, text, timestamptz, text), public.staff_names(),
--   public._clock_taps(text, text, text), public._clock_raw(jsonb), public._clock_out(jsonb), public._clock_ok(text, text);

-- may this tap follow the last one? Same steps as clockNext() in ccf.js and the clock buttons in app.js.
create or replace function public._clock_ok(p_last text, p_type text) returns boolean
language sql immutable set search_path = pg_catalog as $$
  select case when p_last is null then p_type = 'in'
    when p_last in ('in', 'back', 'brkback') then p_type in ('lunch', 'brk', 'out')
    when p_last = 'lunch' then p_type = 'back'
    when p_last = 'brk' then p_type = 'brkback' else false end $$;

-- a CCF day record's taps, also from old records that only have in and out
create or replace function public._clock_raw(d jsonb) returns jsonb
language sql immutable set search_path = pg_catalog as $$
  select case when jsonb_typeof(d->'ev') = 'array' and jsonb_array_length(d->'ev') > 0 then d->'ev' else coalesce((
    select jsonb_agg(jsonb_build_object('t', k, 'ts', d->>k)) from unnest(array['in', 'out']) k where coalesce(d->>k, '') <> ''), '[]') end $$;

-- one person's taps on one day in Sri Lanka, oldest first: GLO from co/gd/att, CCF from co/ccf/presence
create or replace function public._clock_taps(p_co text, p_sid text, p_day text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'type', x.type, 'ts', x.ts) order by x.ts), '[]') from (
    select split_part(path, '/', 4) id, data->>'type' as type, data->>'ts' ts from public.docs
    where p_co = 'gd' and coll = 'co/gd/att' and data->>'sid' = p_sid
      and data->>'ts' >= to_char((p_day || ' 00:00+05:30')::timestamptz at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS')
      and data->>'ts' < to_char((p_day || ' 00:00+05:30')::timestamptz at time zone 'utc' + interval '1 day', 'YYYY-MM-DD"T"HH24:MI:SS')
    union all
    select e->>'id', e->>'t', e->>'ts' from public.docs, jsonb_array_elements(public._clock_raw(data)) e
    where p_co = 'ccf' and path = 'co/ccf/presence/' || p_sid || '~' || p_day) x $$;

create or replace function public._clock_out(ev jsonb) returns jsonb
language sql immutable set search_path = pg_catalog as $$ select coalesce(jsonb_agg(e - 'id' order by e->>'ts'), '[]') from jsonb_array_elements(ev) e $$;

-- The person always comes from the PIN sign-in on this device (pin_check with p_login true), never from the app.
--   p_type   in | lunch | back | brk | brkback | out, 'auto' = clock in at the first sign-in of the day
--            (not for the owner and accounts), null = only read today's taps
--   p_id     the app's own number for the tap, 10 to 40 small letters and numbers: sending it again changes nothing
--   p_dev_ts the time on the device. Within 3 minutes the server's time is used; an older one is an offline tap: it keeps
--            its time and is flagged and logged by att_server_time, up to 3 days back. A time ahead becomes the server's time.
--   p_src    photoapp | aistudio
-- Answer: {ok, co, id, day, last, done, taps:[{type, ts}]}; done = this call saved a tap.
-- Errors: {ok:false, error}: login (nobody signed in here in the last 18 hours), type, id, old, state (that tap can't follow the last one).
create or replace function public.staff_clock(p_id text default null, p_type text default null, p_dev_ts timestamptz default null, p_src text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions; t timestamptz := least(coalesce(p_dev_ts, now()), now()); d text; ev jsonb; before jsonb; v_last text;
  typ text := case when p_type = 'auto' then 'in' else p_type end; rl text; done boolean := false; at text; ref text; old jsonb; auto jsonb; late boolean;
begin
  select x.* into s from public.pin_sessions x join public.staff_pins q on q.co = x.co and q.sid = x.sid
  where auth.uid() is not null and public.my_staff() is null and x.session_id = auth.jwt()->>'session_id'
    and not q.must_change and x.at > now() - interval '18 hours';
  if s.session_id is null or public._pin_person(s.co, s.sid) is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if typ is not null then
    if typ not in ('in', 'lunch', 'back', 'brk', 'brkback', 'out') then return jsonb_build_object('ok', false, 'error', 'type'); end if;
    if coalesce(p_id, '') !~ '^[a-z0-9]{10,40}$' then return jsonb_build_object('ok', false, 'error', 'id'); end if;
    if t < now() - interval '3 days' then return jsonb_build_object('ok', false, 'error', 'old'); end if;
  else t := now(); end if;
  late := t < now() - interval '3 minutes';
  if not late then t := now(); end if;
  d := to_char(t at time zone 'Asia/Colombo', 'YYYY-MM-DD');
  at := to_char(t at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  rl := public._pin_person(s.co, s.sid)->>'role';
  auto := case when p_type = 'auto' then '{"auto":true}'::jsonb else '{}'::jsonb end;
  ref := 'co/ccf/presence/' || s.sid || '~' || d;
  perform pg_advisory_xact_lock(hashtextextended('staff_clock|' || s.co || '|' || s.sid, 0));   -- two apps at the same moment

  ev := public._clock_taps(s.co, s.sid, d);
  if typ is not null and not (p_type = 'auto' and coalesce(rl, '') in ('owner', 'accountant')) then
    select coalesce(jsonb_agg(e order by e->>'ts'), '[]') into before from jsonb_array_elements(ev) e where e->>'ts' <= at;
    v_last := before->-1->>'type';
    if exists (select 1 from jsonb_array_elements(ev) e where e->>'id' = p_id)
       or exists (select 1 from public.docs where path in ('co/gd/att/' || p_id, 'co/gd/attvoid/' || p_id)) then null;   -- sent again, or removed by the owner
    elsif v_last is not distinct from typ or (typ = 'in' and v_last is not null) then null;                               -- already so
    elsif not public._clock_ok(v_last, typ) then
      return jsonb_build_object('ok', false, 'error', 'state', 'co', s.co, 'id', s.sid, 'day', d, 'last', ev->-1->>'type', 'taps', public._clock_out(ev));
    else
      if s.co = 'gd' then
        insert into public.docs(path, coll, ts, updated_at, data) values ('co/gd/att/' || p_id, 'co/gd/att', at, now(),
          jsonb_build_object('sid', s.sid, 'type', typ, 'ts', at, 'by', s.sid, 'src', coalesce(p_src, 'app')) || auto);
      else
        insert into public.docs(path, coll, updated_at, data) values (ref, 'co/ccf/presence', now(), jsonb_build_object('sid', s.sid, 'date', d))
        on conflict (path) do nothing;
        select data into old from public.docs where path = ref for update;
        old := old || jsonb_build_object('last', at, 'ev', (select jsonb_agg(e order by e->>'ts') from (
          select e from jsonb_array_elements(public._clock_raw(old)) e
          union all select jsonb_build_object('t', typ, 'ts', at, 'id', p_id, 'src', coalesce(p_src, 'app')) || auto
            || case when late then jsonb_build_object('srvTs', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) else '{}' end) q));
        if typ = 'in' then old := old || jsonb_build_object('in', at); end if;
        if typ = 'out' then old := old || jsonb_build_object('out', at); end if;
        update public.docs set data = old, updated_at = now() where path = ref;
        if late then insert into public.activity_log(ts, co, who, device, action, detail)
          values (now(), 'ccf', s.sid, 'server', 'clock', s.sid || ' · ' || typ || ' at ' || to_char(t at time zone 'Asia/Colombo', 'DD Mon HH24:MI')
            || ' reached the server late (the device was offline)'); end if;
      end if;
      done := true;
      ev := public._clock_taps(s.co, s.sid, d);
    end if;
  end if;
  return jsonb_build_object('ok', true, 'co', s.co, 'id', s.sid, 'day', d, 'last', ev->-1->>'type', 'done', done, 'taps', public._clock_out(ev));
end $$;

-- the names for a sign-in screen: people who are working here, nothing else about them
create or replace function public.staff_names() returns table(co text, id text, name text, role text)
language sql stable security definer set search_path = public as $$
  select v.co, o->>'id', o->>'name', o->>'role'
  from (values ('gd', 'co/gd/cfg/staff'), ('ccf', 'co/ccf/cfg/team')) v(co, path)
  join public.docs d on d.path = v.path, jsonb_array_elements(d.data->'list') with ordinality x(o, n)
  where auth.uid() is not null and public.my_staff() is null and coalesce((o->>'active')::boolean, true)
    and exists (select 1 from public.staff_pins p where p.co = v.co and p.sid = o->>'id')
  order by v.co desc, x.n $$;

revoke all on function public._clock_ok(text, text), public._clock_raw(jsonb), public._clock_taps(text, text, text), public._clock_out(jsonb),
  public.staff_clock(text, text, timestamptz, text), public.staff_names() from public, anon, authenticated;
grant execute on function public.staff_clock(text, text, timestamptz, text), public.staff_names() to authenticated;
