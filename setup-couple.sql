-- Candid Cine Frame private couple area (couple.html), 12 Dec 2026. Safe to run again.
-- A couple opens couple.html?c=CODE and types their PIN. They can only see their own job
-- (dates, venues, progress, payments) and add planning details. 5 wrong PINs = locked 15 minutes.

create table if not exists public.couple_links (
  code         text primary key,
  job_id       text not null,
  pin_hash     text not null,
  active       boolean not null default true,
  fails        int not null default 0,
  locked_until timestamptz,
  created_at   timestamptz not null default now(),
  created_by   text
);
create table if not exists public.couple_data (
  code       text not null references public.couple_links(code) on delete cascade,
  section    text not null,
  data       jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text,
  primary key (code, section)
);
alter table public.couple_links enable row level security;
alter table public.couple_data  enable row level security;
drop policy if exists "studio reads couple links" on public.couple_links;
drop policy if exists "studio reads couple data"  on public.couple_data;
create policy "studio reads couple links" on public.couple_links for select to authenticated using (true);
create policy "studio reads couple data"  on public.couple_data  for select to authenticated using (true);
grant select on public.couple_links, public.couple_data to authenticated;

-- Owner / studio makes (or remakes) a job's link. Returns the code.
create or replace function public.couple_make(p_job text, p_pin text, p_code text, p_by text)
returns text language plpgsql security definer set search_path = public, extensions as $$
begin
  if auth.uid() is null or public.my_staff() is not null then raise exception 'not allowed'; end if;
  if p_pin !~ '^[0-9]{6}$' or length(p_code) < 10 then raise exception 'bad pin or code'; end if;
  update public.couple_links set active = false where job_id = p_job and code <> p_code;
  insert into public.couple_links(code, job_id, pin_hash, created_by)
  values (p_code, p_job, crypt(p_pin, gen_salt('bf')), p_by)
  on conflict (code) do update set pin_hash = excluded.pin_hash, active = true, fails = 0, locked_until = null;
  return p_code;
end $$;
revoke all on function public.couple_make(text,text,text,text) from public;
grant execute on function public.couple_make(text,text,text,text) to authenticated;

-- PIN check shared by open/save. Returns the job id, or an error word starting with '!'.
-- (It never raises on a wrong PIN, so the failed-try count is kept.)
create or replace function public.couple_check(p_code text, p_pin text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare l public.couple_links;
begin
  select * into l from public.couple_links where code = p_code and active;
  if not found then return '!notfound'; end if;
  if l.locked_until is not null and l.locked_until > now() then return '!locked'; end if;
  if l.pin_hash <> crypt(coalesce(p_pin,''), l.pin_hash) then
    if l.fails + 1 >= 5 then
      update public.couple_links set fails = 0, locked_until = now() + interval '15 minutes' where code = p_code;
      return '!locked';
    end if;
    update public.couple_links set fails = fails + 1 where code = p_code;
    return '!wrongpin';
  end if;
  if l.fails > 0 then update public.couple_links set fails = 0 where code = p_code; end if;
  return l.job_id;
end $$;
revoke all on function public.couple_check(text,text) from public;

create or replace function public.couple_open(p_code text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare jid text; j jsonb; m jsonb; s jsonb; tot numeric; paid numeric; sheets numeric; first_date text; d jsonb;
begin
  jid := public.couple_check(p_code, p_pin);
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  select data into j from public.docs where path = 'co/ccf/jobs/' || jid;
  select data into m from public.docs where path = 'co/ccf/money/' || jid;
  select data into s from public.docs where path = 'co/ccf/cfg/settings';
  sheets := greatest(0, coalesce((j->'steps'->'design'->>'sheets')::numeric,0) - coalesce((j->>'albumSheets')::numeric,0));
  if coalesce((j->>'albumSheets')::numeric,0) = 0 then sheets := 0; end if;
  tot := coalesce((m->>'total')::numeric,0) - coalesce((m->>'pkgDisc')::numeric,0) - coalesce((m->>'disc')::numeric,0)
       + coalesce((select sum((x->>'amt')::numeric) from jsonb_array_elements(coalesce(m->'extras','[]')) x),0)
       + sheets * coalesce((s->>'extraSheet')::numeric,0);
  paid := coalesce((select sum((x->>'amt')::numeric) from jsonb_array_elements(coalesce(m->'pays','[]')) x),0);
  select min(e->>'date') into first_date from jsonb_array_elements(coalesce(j->'events','[]')) e where coalesce(e->>'date','') ~ '^\d{4}-\d{2}-\d{2}$';
  select coalesce(jsonb_object_agg(section, data), '{}'::jsonb) into d from public.couple_data where code = p_code;
  return jsonb_build_object(
    'job', jsonb_build_object('no', j->'no', 'title', j->'title', 'client', j->'client', 'photo', j->'photo', 'video', j->'video', 'album', j->'album',
           'events', coalesce((select jsonb_agg(jsonb_build_object('date',e->'date','name',e->'name','time',e->'time','venue',e->'venue','done',e->'done') order by e->>'date')
                               from jsonb_array_elements(coalesce(j->'events','[]')) e),'[]'::jsonb),
           'steps', coalesce((select jsonb_object_agg(k, true) from jsonb_object_keys(coalesce(j->'steps','{}')) k),'{}'::jsonb),
           -- Links the studio saved for the couple when ticking a step (e.g. Google Drive photos), 20 Dec 2026
           'links', coalesce((select jsonb_object_agg(k, j->'steps'->k->>'link') from unnest(array['notified','pdeliver','preview','vpreview','vdelivered']) k
                              where coalesce(j->'steps'->k->>'link','') ~* '^https://'),'{}'::jsonb),
           'status', j->'status'),
    'money', case when m is null or coalesce((j->'couple'->>'hideMoney')::boolean,false) then null else jsonb_build_object('total', tot, 'paid', paid, 'balance', tot - paid,
           'due', case when first_date is null then null else to_char(first_date::date - coalesce((s->>'balanceDays')::int,14), 'YYYY-MM-DD') end) end,
    'galleries', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title,
           'sections', coalesce((select jsonb_agg(jsonb_build_object('name', x.sec, 'count', x.n, 'thumb', x.th) order by x.first)
                         from (select coalesce(i.section,'') sec, count(*) n, min(i.sort) first,
                                      (array_agg(coalesce(i.thumb,i.path) order by i.sort, i.id))[1] th
                               from public.gallery_item i where i.gallery_id = g.id and i.kind = 'photo' group by 1) x), '[]'::jsonb))
           order by g.created_at)
         from public.gallery g where g.job_id = jid), '[]'::jsonb),
    'studio', jsonb_build_object('name', s->'name', 'whatsapp', s->'whatsapp', 'address', s->'address'),
    'data', d);
end $$;
revoke all on function public.couple_open(text,text) from public;
grant execute on function public.couple_open(text,text) to anon, authenticated;

drop function if exists public.couple_save(text,text,text,jsonb,text);
create or replace function public.couple_save(p_code text, p_pin text, p_section text, p_data jsonb, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t timestamptz := now(); jid text;
begin
  jid := public.couple_check(p_code, p_pin);
  if jid like '!%' then return jsonb_build_object('error', substr(jid,2)); end if;
  if p_section not in ('people','places','vendors','schedule','style','social','notes') then raise exception 'bad section'; end if;
  if length(p_data::text) > 60000 then raise exception 'too long'; end if;
  insert into public.couple_data(code, section, data, updated_at, updated_by)
  values (p_code, p_section, p_data, t, left(coalesce(p_by,''),60))
  on conflict (code, section) do update set data = excluded.data, updated_at = t, updated_by = excluded.updated_by;
  return jsonb_build_object('ok', true, 'at', t);
end $$;
revoke all on function public.couple_save(text,text,text,jsonb,text) from public;
grant execute on function public.couple_save(text,text,text,jsonb,text) to anon, authenticated;
