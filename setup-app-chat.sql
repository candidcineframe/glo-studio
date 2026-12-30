-- App improvements: one chat where the staff of both companies write what should be better in our apps, and Claude's reading of that one chat.
-- Given to the owner on 30 Dec 2026 together with one line that switches it on. Needs setup-staff-link.sql and setup-staff-alerts.sql. Safe to run twice. No stored message changes.
-- It puts seven small additions into three functions of the staff link and one into its alerts, and stops, changing nothing, if a place is not as expected.
-- (The same additions stand in setup-staff-link.sql and setup-staff-alerts.sql, for a fresh set-up.) Undo: undo-app-chat.sql.
begin;
-- "App improvements": one chat for the staff of both companies (owner, 30 Dec 2026). Off until the owner ticks it in GLO Books, Settings (settings.appsChat)
create or replace function public._sl_apps() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select data->>'appsChat' = 'true' from public.docs where path = 'co/gd/cfg/settings'), false) $$;
revoke all on function public._sl_apps() from public, anon, authenticated;
do $do$
declare r record; f text;
begin
  for r in select * from (values
    ('public._sl_mine(text,text,text)', $q$select coalesce(p_ch = 'all~' || p_co or exists (select 1$q$, $q$select coalesce(p_ch = 'all~' || p_co or (p_ch = 'all~apps' and public._sl_apps()) or exists (select 1$q$),
    ('public._sl_view(text,text)', $q$mc as (select 'all~' || p_co ch union select public._sl_dm($q$, $q$mc as (select 'all~' || p_co ch union select 'all~apps' where public._sl_apps() union select public._sl_dm($q$),
    ('public._sl_view(text,text)', $q$   'reads', coalesce((select data->'ch' from$q$, $q$   'apps', case when public._sl_apps() then (select jsonb_object_agg(case when p.role = 'owner' then 'vasanth' else p.id end, p.name) from (values ('gd'), ('ccf')) c(k), lateral public._sl_people(c.k) p) end,   -- names of both companies for the chat App improvements
   'reads', coalesce((select data->'ch' from$q$),
    ('public.staff_link(text,text,jsonb)', $q$(select data->>'data' from public.docs where path = 'co/' || co || '/linkfile/' || (d->'file'->>'doc'))$q$, $q$(select data->>'data' from public.docs where path = 'co/' || co || '/linkfile/' || (d->'file'->>'doc') or (d->>'ch' = 'all~apps' and path in ('co/gd/linkfile/' || (d->'file'->>'doc'), 'co/ccf/linkfile/' || (d->'file'->>'doc'))) limit 1)$q$),
    ('public.staff_link(text,text,jsonb)', $q$x := case when (a->>'imp')::boolean then$q$, $q$x := case when (a->>'imp')::boolean and t <> 'all~apps' then$q$),
    ('public.staff_link(text,text,jsonb)', $q$delete from public.docs where path = 'co/ccf/chat/' || v or path = 'co/' || co || '/linkfile/' || (d->'file'->>'doc');$q$, $q$delete from public.docs where path = 'co/ccf/chat/' || v or path = 'co/' || co || '/linkfile/' || (d->'file'->>'doc') or (d->>'ch' = 'all~apps' and path in ('co/gd/linkfile/' || (d->'file'->>'doc'), 'co/ccf/linkfile/' || (d->'file'->>'doc')));$q$),
    ('public.staff_link(text,text,jsonb)', $q$if t is null or not (t = 'all~' || co or (t like$q$, $q$if t is null or not (t = 'all~' || co or (t = 'all~apps' and public._sl_apps()) or (t like$q$),
    ('public._sl_alert()', $q$begin
  if not exists (select 1 from public.link_push) or$q$, $q$begin
  if new.data->>'ch' = 'all~apps' then return null; end if;   -- App improvements never rings: the owner gets one short list instead
  if not exists (select 1 from public.link_push) or$q$)) v(fn, was, now_) loop
    f := pg_get_functiondef(r.fn::regprocedure);
    if strpos(f, r.now_) > 0 then continue; end if;                                                          -- already done
    if (length(f) - length(replace(f, r.was, ''))) / length(r.was) <> 1 then raise exception 'App improvements: % is not as expected, nothing was changed', r.fn; end if;
    execute replace(f, r.was, r.now_);
  end loop;
end $do$;

-- Claude's reading. It can give out this ONE chat only: the name of the chat is fixed here. Nobody signed in, no phone and no page can call it.
-- apps_chat() = what is new since the last list. apps_chat('<last>') = the list was given, go on after that message.
create table if not exists public.link_apps (id int primary key check (id = 1), upto text not null default '', at timestamptz not null default now());
alter table public.link_apps enable row level security; revoke all on public.link_apps from public, anon, authenticated;
create or replace function public.apps_chat(p_done text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare since text;
begin
  if p_done is not null then
    if p_done !~ '^\d{4}-\d\d-\d\dT[0-9:.]+Z$' then return '{"ok":false,"error":"time"}'; end if;
    insert into public.link_apps(id, upto) values (1, p_done) on conflict (id) do update set upto = greatest(link_apps.upto, excluded.upto), at = now(); end if;
  since := coalesce((select upto from public.link_apps where id = 1), '');
  return (select jsonb_build_object('ok', true, 'new', coalesce(jsonb_agg(jsonb_build_object('who', coalesce(n.name, m.w), 'co', coalesce(n.co, ''), 'ts', m.ts, 'text', m.txt, 'photo', m.pho, 'file', m.fil) order by m.ts), '[]'), 'last', coalesce(max(m.ts), since))
    from (select data->>'from' w, data->>'ts' ts, coalesce(data->>'text', '') txt, coalesce(data->>'img', '') <> '' pho, data->'file'->>'name' fil
        from public.docs where coll = 'co/ccf/chat' and data->>'ch' = 'all~apps' and data->>'ts' > since order by data->>'ts' limit 200) m
      left join lateral (select p.name, c.k co from (values ('gd'), ('ccf')) c(k), lateral public._sl_people(c.k) p where case when p.role = 'owner' then 'vasanth' else p.id end = m.w limit 1) n on true);
end $$;
revoke all on function public.apps_chat(text) from public, anon, authenticated;
commit;
