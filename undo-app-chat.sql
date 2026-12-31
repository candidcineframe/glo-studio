-- Way back for setup-app-chat.sql. The messages stay stored. Quicker: untick "App improvements chat" in GLO Books, Settings.
begin;
do $do$
declare r record; f text;
begin
  for r in select * from (values
    ('public._sl_mine(text,text,text)', $q$select coalesce(p_ch = 'all~' || p_co or (p_ch = 'all~apps' and public._sl_apps()) or exists (select 1$q$, $q$select coalesce(p_ch = 'all~' || p_co or exists (select 1$q$),
    ('public._sl_view(text,text)', $q$mc as (select 'all~' || p_co ch union select 'all~apps' where public._sl_apps() union select public._sl_dm($q$, $q$mc as (select 'all~' || p_co ch union select public._sl_dm($q$),
    ('public._sl_view(text,text)', $q$   'apps', case when public._sl_apps() then (select jsonb_object_agg(case when p.role = 'owner' then 'vasanth' else p.id end, p.name) from (values ('gd'), ('ccf')) c(k), lateral public._sl_people(c.k) p) end,   -- names of both companies for the chat App improvements
   'reads', coalesce((select data->'ch' from$q$, $q$   'reads', coalesce((select data->'ch' from$q$),
    ('public.staff_link(text,text,jsonb)', $q$(select data->>'data' from public.docs where path = 'co/' || co || '/linkfile/' || (d->'file'->>'doc') or (d->>'ch' = 'all~apps' and path in ('co/gd/linkfile/' || (d->'file'->>'doc'), 'co/ccf/linkfile/' || (d->'file'->>'doc'))) limit 1)$q$, $q$(select data->>'data' from public.docs where path = 'co/' || co || '/linkfile/' || (d->'file'->>'doc'))$q$),
    ('public.staff_link(text,text,jsonb)', $q$x := case when (a->>'imp')::boolean and t <> 'all~apps' then$q$, $q$x := case when (a->>'imp')::boolean then$q$),
    ('public.staff_link(text,text,jsonb)', $q$delete from public.docs where path = 'co/ccf/chat/' || v or path = 'co/' || co || '/linkfile/' || (d->'file'->>'doc') or (d->>'ch' = 'all~apps' and path in ('co/gd/linkfile/' || (d->'file'->>'doc'), 'co/ccf/linkfile/' || (d->'file'->>'doc')));$q$, $q$delete from public.docs where path = 'co/ccf/chat/' || v or path = 'co/' || co || '/linkfile/' || (d->'file'->>'doc');$q$),
    ('public.staff_link(text,text,jsonb)', $q$if t is null or not (t = 'all~' || co or (t = 'all~apps' and public._sl_apps()) or (t like$q$, $q$if t is null or not (t = 'all~' || co or (t like$q$),
    ('public._sl_alert()', $q$begin
  if new.data->>'ch' = 'all~apps' then return null; end if;   -- App improvements never rings: the owner gets one short list instead
  if not exists (select 1 from public.link_push) or$q$, $q$begin
  if not exists (select 1 from public.link_push) or$q$)) v(fn, was, now_) loop
    f := pg_get_functiondef(r.fn::regprocedure);
    if strpos(f, r.was) = 0 then continue; end if;
    execute replace(f, r.was, r.now_);
  end loop;
end $do$;
drop function if exists public.apps_chat(text), public._sl_apps();
drop table if exists public.link_apps;
commit;
