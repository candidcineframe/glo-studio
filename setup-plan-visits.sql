-- Candid Cine Frame price page (www.candidcineframe.com/plan/): count visits and time spent, and one link per new customer.
-- Asked by Vasanth, 29 Dec 2026. Only adds things and starts switched OFF, so nothing is counted until the owner turns it on.
-- Needs setup-read-limits.sql (pin_who). Safe to run twice. Test: tests/plan-visits.sh
--
-- Kept for a visit: when it began, how many seconds the page was in use, if this phone or computer came for the first time, and the
-- customer's own link if they used one. NOT kept: name, number, address of the internet line, kind of phone, what they looked at.
-- Visits are deleted by themselves after 12 months.

create table if not exists public.ccf_plan_links (
  code text primary key,
  name text not null,                       -- what the owner typed, for the owner only; the page never gets it
  made_at timestamptz not null default now(),
  removed_at timestamptz
);
create table if not exists public.ccf_plan_visits (
  id uuid primary key,                      -- made by the page for one visit, not for a person
  code text references public.ccf_plan_links(code) on delete set null,
  started_at timestamptz not null default now(),
  secs int not null default 0,
  first boolean not null default false
);
create index if not exists ccf_plan_visits_at on public.ccf_plan_visits(started_at);
create index if not exists ccf_plan_visits_code on public.ccf_plan_visits(code) where code is not null;
create table if not exists public.ccf_plan_count (one boolean primary key default true check (one), is_on boolean not null default false, since timestamptz);
insert into public.ccf_plan_count(one) values (true) on conflict do nothing;
alter table public.ccf_plan_links enable row level security;    -- no policies: only the two functions below reach these tables
alter table public.ccf_plan_visits enable row level security;
alter table public.ccf_plan_count enable row level security;
revoke all on public.ccf_plan_links, public.ccf_plan_visits, public.ccf_plan_count from public, anon, authenticated;

-- the page. p: {id, k: code of the link, s: seconds so far, first}. With no id it only answers if counting is on and if the link is ours.
create or replace function public.ccf_plan_visit(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_on boolean; c text; v uuid; s int;
begin
  select is_on into v_on from public.ccf_plan_count;
  if not coalesce(v_on, false) or p is null or length(p::text) > 400 then return jsonb_build_object('on', false); end if;
  select l.code into c from public.ccf_plan_links l where l.code = p->>'k' and l.removed_at is null;
  if coalesce(p->>'id','') ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
    v := (p->>'id')::uuid;
    s := case when p->>'s' ~ '^\d{1,6}$' then least((p->>'s')::int, 14400) else 0 end;
    -- never more time than has really passed since the visit began
    update public.ccf_plan_visits set secs = greatest(secs, least(s, extract(epoch from now() - started_at)::int + 15)) where id = v;
    if not found and (select count(*) from public.ccf_plan_visits where started_at > now() - interval '1 day') < 2000 then
      delete from public.ccf_plan_visits where started_at < now() - interval '12 months';
      insert into public.ccf_plan_visits(id, code, secs, first) values (v, c, least(s, 15), coalesce(p->>'first','') = 'true') on conflict do nothing;
    end if;
  end if;
  return jsonb_build_object('on', true, 'mine', c is not null);
end $$;

-- GLO Books, owner only. act: list | make (arg = name) | name (arg = code, more = new name) | remove | back (arg = code) | on | off
create or replace function public.ccf_plan_desk(act text, arg text default null, more text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c text; n text;
begin
  if coalesce(public.pin_who(),'') not like 'owner|%' then return jsonb_build_object('error','owner only'); end if;
  if act in ('make','name') then
    n := left(trim(coalesce(case act when 'make' then arg else more end,'')), 80);
    if n = '' then return jsonb_build_object('error','name needed'); end if;
  end if;
  if act = 'make' then
    c := encode(gen_random_bytes(6), 'hex');
    insert into public.ccf_plan_links(code, name) values (c, n);
  elsif act = 'name' then update public.ccf_plan_links set name = n where code = arg;
  elsif act = 'remove' then update public.ccf_plan_links set removed_at = now() where code = arg and removed_at is null;
  elsif act = 'back' then update public.ccf_plan_links set removed_at = null where code = arg;
  elsif act = 'on' then update public.ccf_plan_count set is_on = true, since = coalesce(since, now()) where one;   -- the live server refuses an update without WHERE
  elsif act = 'off' then update public.ccf_plan_count set is_on = false where one;
  elsif act is distinct from 'list' then return jsonb_build_object('error','unknown'); end if;
  return (select jsonb_build_object('on', k.is_on, 'since', k.since, 'new', c,
    'links', (select coalesce(jsonb_agg(jsonb_build_object('code', l.code, 'name', l.name, 'made', l.made_at, 'gone', l.removed_at is not null) order by l.made_at desc), '[]') from public.ccf_plan_links l),
    -- the last 30 days of everybody, and every visit through a customer's link
    'visits', (select coalesce(jsonb_agg(jsonb_build_object('at', x.started_at, 's', x.secs, 'k', x.code, 'first', x.first) order by x.started_at desc), '[]')
      from (select * from public.ccf_plan_visits where code is not null or started_at > now() - interval '30 days' order by started_at desc limit 5000) x))
    from public.ccf_plan_count k);
end $$;

revoke all on function public.ccf_plan_visit(jsonb), public.ccf_plan_desk(text,text,text) from public, anon, authenticated;
grant execute on function public.ccf_plan_visit(jsonb) to anon, authenticated;
grant execute on function public.ccf_plan_desk(text,text,text) to authenticated;

select 'ready: ' || count(*) || ' of 2 functions' as result from pg_proc where proname in ('ccf_plan_visit','ccf_plan_desk') and pronamespace = 'public'::regnamespace;

/* undo (the counts are lost):
drop function public.ccf_plan_visit(jsonb), public.ccf_plan_desk(text,text,text);
drop table public.ccf_plan_visits, public.ccf_plan_links, public.ccf_plan_count;
*/
