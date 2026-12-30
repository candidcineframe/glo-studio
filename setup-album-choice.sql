-- Candid Cine Frame: the album photos WE chose, already marked in the couple's gallery (30 Dec 2026).
-- NOT live. Paste the whole file into Supabase, SQL Editor, New query, Run. Safe to run again. Nothing is deleted.
-- Run setup-one-link.sql (couples' page) first when both go live: links that only look (look-...) need its gallery_look().
--
-- What it adds
--   gallery.album           the layout as the studio made it (album-pages.js works out the couple's pages from it)
--   gallery_item.ours       true = the studio chose this photo for the album
--   gallery_pick.by         'client' = the couple marked it, 'ours' = marked by us before they opened the page
--   gallery_change          every change, with its time: who took which photo out or put it in
--   gallery_ours_save()     signed-in studio only: saves our choice and the layout, and shows it to the couple
-- What changes: gallery_open, gallery_pick_set, gallery_send, gallery_send_logged. A gallery without our choice works exactly as before.

alter table public.gallery      add column if not exists album jsonb;
alter table public.gallery_item add column if not exists ours boolean not null default false;
alter table public.gallery_pick add column if not exists by text not null default 'client';

create table if not exists public.gallery_change (
  id         bigint generated always as identity primary key,
  gallery_id text   not null references public.gallery(id) on delete cascade,
  item_id    bigint not null references public.gallery_item(id) on delete cascade,
  picked     boolean not null,                         -- true = put into the album, false = taken out
  by         text not null check (by in ('client','studio')),
  ts         timestamptz not null default now()
);
create index if not exists gallery_change_g on public.gallery_change (gallery_id, id);
alter table public.gallery_change enable row level security;
drop policy if exists "studio reads changes" on public.gallery_change;
create policy "studio reads changes" on public.gallery_change for select to authenticated using (true);
revoke all on public.gallery_change from anon, authenticated;
grant select on public.gallery_change to authenticated;  -- written only by the functions below, so the record cannot be altered

-- How far the couple's marks are from our choice; kept in state.ours so the job shows it without opening the gallery.
create or replace function public._gallery_ours_count(p_g text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'out', (select count(*) from public.gallery_item i where i.gallery_id = p_g and i.kind = 'photo' and i.ours
              and not exists (select 1 from public.gallery_pick p where p.gallery_id = p_g and p.item_id = i.id)),
    'in',  (select count(*) from public.gallery_pick p join public.gallery_item i on i.id = p.item_id
              where p.gallery_id = p_g and not i.ours)) $$;
revoke all on function public._gallery_ours_count(text) from public, anon, authenticated;

-- The studio saves its choice (all chosen photos, not only new ones) and the layout. p_show: the couple sees it from now on.
-- After it is shown, a photo the couple took out stays out, and a photo the couple marked stays in, whatever we choose later.
create or replace function public.gallery_ours_save(p_g text, p_ids bigint[], p_album jsonb, p_show boolean, p_who text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.gallery; s jsonb; shown boolean; was bigint[]; n int; now_t text := public.gallery_now();
begin
  if coalesce(auth.role(), '') <> 'authenticated' then raise exception 'sign in first'; end if;
  select * into r from public.gallery where id = p_g for update;
  if not found then raise exception 'unknown gallery'; end if;
  if r.state->'photos'->>'sent' is not null then raise exception 'selection already sent'; end if;
  select coalesce(array_agg(id), '{}') into was from public.gallery_item where gallery_id = p_g and ours;
  update public.gallery_item set ours = (id = any(coalesce(p_ids, '{}')))
   where gallery_id = p_g and kind = 'photo' and ours is distinct from (id = any(coalesce(p_ids, '{}')));
  select count(*) into n from public.gallery_item where gallery_id = p_g and ours;
  shown := r.state->'ours'->>'ts' is not null;
  if p_show and n = 0 then raise exception 'no photos chosen'; end if;
  s := r.state;
  if shown or p_show then
    with new as (
      insert into public.gallery_pick (gallery_id, item_id, by)
      select p_g, i.id, 'ours' from public.gallery_item i
       where i.gallery_id = p_g and i.ours and (not shown or i.id <> all(was))
         and coalesce((select c.picked from public.gallery_change c where c.gallery_id = p_g and c.item_id = i.id and c.by = 'client' order by c.id desc limit 1), true)
      on conflict do nothing returning item_id)
    insert into public.gallery_change (gallery_id, item_id, picked, by) select p_g, item_id, true, 'studio' from new where shown;
    with gone as (
      delete from public.gallery_pick p using public.gallery_item i
       where p.gallery_id = p_g and i.id = p.item_id and not i.ours and p.by = 'ours' returning p.item_id)
    insert into public.gallery_change (gallery_id, item_id, picked, by) select p_g, item_id, false, 'studio' from gone;
    s := s || jsonb_build_object('ours', coalesce(s->'ours', '{}'::jsonb) || public._gallery_ours_count(p_g)
           || jsonb_build_object('ts', coalesce(s->'ours'->>'ts', now_t), 'saved', now_t, 'count', n, 'who', p_who));
  end if;
  update public.gallery set album = p_album, state = s, updated_at = now() where id = p_g;
  return s;
end $$;
revoke all on function public.gallery_ours_save(text, bigint[], jsonb, boolean, text) from public, anon;
grant execute on function public.gallery_ours_save(text, bigint[], jsonb, boolean, text) to authenticated;

-- Open a gallery. New: 'ours' and 'album' once our choice is shown; a look-... key shows photos, pages and film only.
create or replace function public.gallery_open(p_g text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.gallery; gid text := p_g; look boolean := p_g like 'look-%'; shown boolean;
begin
  if look then
    if to_regprocedure('public.gallery_look(text)') is null then return null; end if;
    execute 'select public.gallery_look($1)' into gid using p_g;
    if gid is null then return null; end if;
  end if;
  select * into r from public.gallery where id = gid;
  if not found or coalesce((r.data->>'closed')::boolean, false) then return null; end if;
  shown := r.state->'ours'->>'ts' is not null and not look;
  return jsonb_build_object(
    'g', jsonb_build_object('id', p_g, 'title', r.title, 'client', case when look then null else r.client end,
         'data', case when look then jsonb_strip_nulls(jsonb_build_object('open', r.data->'open', 'phone', r.data->'phone', 'plain', r.data->'plain')) else r.data end,
         'state', case when look then '{}'::jsonb else r.state end),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'kind',i.kind,'name',i.name,'section',i.section,
                 'path',i.path,'thumb',i.thumb,'url',i.url,'w',i.w,'h',i.h) || case when shown and i.ours then '{"ours":true}'::jsonb else '{}'::jsonb end
                 order by i.kind, i.sort, i.id)
               from public.gallery_item i where i.gallery_id = gid and (i.path is not null or i.url is not null)), '[]'::jsonb),
    'picks', case when look then '[]'::jsonb else coalesce((select jsonb_agg(p.item_id) from public.gallery_pick p where p.gallery_id = gid), '[]'::jsonb) end,
    'notes', case when look then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'item',n.item_id,'t',n.t,'x',n.x,'y',n.y,'body',n.body,
                 'author',n.author,'round',n.round,'done',n.done,'ts',n.ts) order by n.id)
               from public.gallery_note n where n.gallery_id = gid), '[]'::jsonb) end,
    'links', case when look then '{}'::jsonb else coalesce((select jsonb_object_agg(k, j.data->'steps'->k->>'link')
               from public.docs j, unnest(array['notified','pdeliver','preview','vpreview','vdelivered']) k
               where j.path = 'co/ccf/jobs/' || r.job_id and coalesce(j.data->'steps'->k->>'link','') ~* '^https://'), '{}'::jsonb) end,
    'brand', case when r.data->>'plain' = 'true' then public.album_brand(r.job_id) end)
    || case when look then '{"look":true}'::jsonb else '{}'::jsonb end
    || case when shown and r.album is not null then jsonb_build_object('album', r.album - 'names') else '{}'::jsonb end;
end $$;

-- Mark / unmark a photo. New: every real change is written down with its time. Returns how many are marked now, as before.
create or replace function public.gallery_pick_set(p_g text, p_item bigint, p_on boolean) returns int
language plpgsql security definer set search_path = public as $$
declare r public.gallery; n int;
begin
  select * into r from public.gallery where id = p_g for update;
  if not found or coalesce((r.data->>'closed')::boolean, false) then raise exception 'gallery closed'; end if;
  if r.state->'photos'->>'sent' is not null then raise exception 'selection already sent'; end if;
  if not exists (select 1 from public.gallery_item where id = p_item and gallery_id = p_g and kind = 'photo') then
    raise exception 'unknown photo'; end if;
  if p_on then
    insert into public.gallery_pick (gallery_id, item_id) values (p_g, p_item) on conflict do nothing;
  else
    delete from public.gallery_pick where gallery_id = p_g and item_id = p_item;
  end if;
  get diagnostics n = row_count;
  if n > 0 then
    insert into public.gallery_change (gallery_id, item_id, picked, by) values (p_g, p_item, p_on, 'client');
    if r.state->'ours'->>'ts' is not null then
      update public.gallery set updated_at = now(), state = state || jsonb_build_object('ours',
        (state->'ours') || public._gallery_ours_count(p_g) || jsonb_build_object('last', public.gallery_now())) where id = p_g;
    end if;
  end if;
  return (select count(*) from public.gallery_pick where gallery_id = p_g);
end $$;

-- Send. New: the choice also says how many photos were taken out and put in.
create or replace function public.gallery_send(p_g text, p_what text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.gallery; s jsonb; n int; rnd int; now_t text := public.gallery_now(); d jsonb := '{}'::jsonb;
begin
  select * into r from public.gallery where id = p_g for update;
  if not found or coalesce((r.data->>'closed')::boolean, false) then raise exception 'gallery closed'; end if;
  s := r.state;
  if p_what = 'photos' then
    if s->'photos'->>'sent' is not null then return s; end if;
    select count(*) into n from public.gallery_pick where gallery_id = p_g;
    if n = 0 then raise exception 'no photos picked'; end if;
    if s->'ours'->>'ts' is not null then d := public._gallery_ours_count(p_g); end if;
    s := s || jsonb_build_object('photos', jsonb_build_object('sent', now_t, 'count', n) || d);
    perform public.gallery_tick(r.job_id, 'selected', jsonb_build_object('count', n) || d);
  elsif p_what in ('album_ok', 'album_changes') then
    if s->'album'->>'sent' is not null then return s; end if;
    rnd := coalesce((s->'album'->>'round')::int, 1);
    select count(*) into n from public.gallery_note n2 join public.gallery_item i on i.id = n2.item_id
     where n2.gallery_id = p_g and i.kind = 'album' and n2.round = rnd and n2.author = 'client';
    if p_what = 'album_changes' and n = 0 then raise exception 'no notes'; end if;
    s := s || jsonb_build_object('album', coalesce(s->'album', '{}'::jsonb) || jsonb_build_object(
           'round', rnd, 'sent', now_t, 'notes', n, 'ok', case when p_what = 'album_ok' then to_jsonb(now_t) else 'null'::jsonb end));
    if p_what = 'album_ok' then perform public.gallery_tick(r.job_id, 'confirmed', '{}'::jsonb); end if;
  elsif p_what = 'video' then
    if s->'video'->>'sent' is not null then return s; end if;
    rnd := coalesce((s->'video'->>'round')::int, 1);
    select count(*) into n from public.gallery_note n2 join public.gallery_item i on i.id = n2.item_id
     where n2.gallery_id = p_g and i.kind = 'video' and n2.round = rnd and n2.author = 'client';
    s := s || jsonb_build_object('video', coalesce(s->'video', '{}'::jsonb) || jsonb_build_object('round', rnd, 'sent', now_t, 'notes', n));
  else
    raise exception 'unknown action';
  end if;
  update public.gallery set state = s, updated_at = now() where id = p_g;
  return s;
end $$;

create or replace function public.gallery_send_logged(p_g text, p_what text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s jsonb;
begin
  s := public.gallery_send(p_g, p_what);
  perform public.gallery_log(p_g, case p_what when 'photos' then 'client sent photo selection'
    when 'album_ok' then 'client confirmed album' when 'album_changes' then 'client sent album corrections'
    else 'client sent film notes' end,
    case p_what when 'photos' then (s->'photos'->>'count') || ' photos'
        || case when s->'photos' ? 'out' then ' (' || (s->'photos'->>'out') || ' of ours taken out, ' || (s->'photos'->>'in') || ' added)' else '' end
      when 'album_changes' then (s->'album'->>'notes') || ' notes' when 'video' then (s->'video'->>'notes') || ' notes' else null end);
  return s;
end $$;

-- The answer must be 6 rows, all "ok".
select x as part, case when to_regprocedure(x) is not null then 'ok' else 'MISSING' end as result
  from unnest(array['public.gallery_ours_save(text,bigint[],jsonb,boolean,text)','public._gallery_ours_count(text)','public.gallery_open(text)',
    'public.gallery_pick_set(text,bigint,boolean)','public.gallery_send(text,text)','public.gallery_send_logged(text,text)']) x;
