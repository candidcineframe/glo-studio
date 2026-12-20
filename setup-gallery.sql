-- Candid Cine Frame — client gallery (photo selection, album preview, film review)
-- Paste this whole file into Supabase → SQL Editor → New query → Run. Safe to run again.
--
-- How it is protected:
--   • Clients never sign in. Each gallery has a long secret id in its link; without it nothing can be seen.
--   • Clients can only do five things, through the functions below: open, heart a photo,
--     add/remove a note, and send. They cannot read other galleries or anything else in the database.
--   • Studio computers and the owner (signed in) manage everything.

-- 1. Tables ------------------------------------------------------------------
create table if not exists public.gallery (
  id         text primary key check (length(id) >= 20),   -- secret link id
  job_id     text,                                         -- CCF job id (co/ccf/jobs/<job_id>)
  title      text,
  client     text,
  data       jsonb not null default '{}'::jsonb,            -- settings: sheets, perSheet, sheetPrice, message, open sections
  state      jsonb not null default '{}'::jsonb,            -- what the client has sent: photos, album, video
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.gallery_item (
  id         bigint generated always as identity primary key,
  gallery_id text not null references public.gallery(id) on delete cascade,
  kind       text not null check (kind in ('photo','album','video')),
  name       text not null,             -- original file name, e.g. DSC_1234.jpg
  section    text,                      -- folder name, e.g. "Ceremony"
  path       text,                      -- preview file in the 'gallery' storage bucket
  thumb      text,                      -- small grid copy
  url        text,                      -- video hosted elsewhere (YouTube or a direct link)
  w int, h int,
  bytes      bigint not null default 0,
  sort       int not null default 0,
  created_at timestamptz default now()
);
create index if not exists gallery_item_g on public.gallery_item (gallery_id, kind, sort);

create table if not exists public.gallery_pick (
  gallery_id text   not null references public.gallery(id) on delete cascade,
  item_id    bigint not null references public.gallery_item(id) on delete cascade,
  ts         timestamptz default now(),
  primary key (gallery_id, item_id)
);

create table if not exists public.gallery_note (
  id         bigint generated always as identity primary key,
  gallery_id text   not null references public.gallery(id) on delete cascade,
  item_id    bigint not null references public.gallery_item(id) on delete cascade,
  t          numeric,                   -- seconds into the film
  x          numeric, y numeric,        -- % position on an album page
  body       text not null,
  author     text not null default 'client',
  round      int  not null default 1,
  done       boolean not null default false,
  ts         timestamptz default now()
);
create index if not exists gallery_note_g on public.gallery_note (gallery_id, item_id);

-- 2. Studio access (signed-in accounts) -------------------------------------
alter table public.gallery      enable row level security;
alter table public.gallery_item enable row level security;
alter table public.gallery_pick enable row level security;
alter table public.gallery_note enable row level security;
drop policy if exists "studio all" on public.gallery;
drop policy if exists "studio all" on public.gallery_item;
drop policy if exists "studio all" on public.gallery_pick;
drop policy if exists "studio all" on public.gallery_note;
create policy "studio all" on public.gallery      for all to authenticated using (true) with check (true);
create policy "studio all" on public.gallery_item for all to authenticated using (true) with check (true);
create policy "studio all" on public.gallery_pick for all to authenticated using (true) with check (true);
create policy "studio all" on public.gallery_note for all to authenticated using (true) with check (true);
grant select, insert, update, delete on public.gallery, public.gallery_item, public.gallery_pick, public.gallery_note to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- 3. What a client can do (no sign-in) --------------------------------------
create or replace function public.gallery_now() returns text
language sql stable as $$ select to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') $$;

-- Open a gallery: everything the client page needs, in one call.
create or replace function public.gallery_open(p_g text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.gallery;
begin
  select * into r from public.gallery where id = p_g;
  if not found or coalesce((r.data->>'closed')::boolean, false) then return null; end if;
  return jsonb_build_object(
    'g', jsonb_build_object('id', r.id, 'title', r.title, 'client', r.client, 'data', r.data, 'state', r.state),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'kind',i.kind,'name',i.name,'section',i.section,
                 'path',i.path,'thumb',i.thumb,'url',i.url,'w',i.w,'h',i.h) order by i.kind, i.sort, i.id)
               from public.gallery_item i where i.gallery_id = p_g and (i.path is not null or i.url is not null)), '[]'::jsonb),
    'picks', coalesce((select jsonb_agg(p.item_id) from public.gallery_pick p where p.gallery_id = p_g), '[]'::jsonb),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'item',n.item_id,'t',n.t,'x',n.x,'y',n.y,'body',n.body,
                 'author',n.author,'round',n.round,'done',n.done,'ts',n.ts) order by n.id)
               from public.gallery_note n where n.gallery_id = p_g), '[]'::jsonb),
    -- Drive links saved on the job's steps, shown while the gallery has no files yet (20 Dec 2026)
    'links', coalesce((select jsonb_object_agg(k, j.data->'steps'->k->>'link')
               from public.docs j, unnest(array['notified','pdeliver','preview','vpreview','vdelivered']) k
               where j.path = 'co/ccf/jobs/' || r.job_id and coalesce(j.data->'steps'->k->>'link','') ~* '^https://'), '{}'::jsonb));
end $$;

-- Heart / un-heart a photo. Returns how many are picked now.
create or replace function public.gallery_pick_set(p_g text, p_item bigint, p_on boolean) returns int
language plpgsql security definer set search_path = public as $$
declare r public.gallery;
begin
  select * into r from public.gallery where id = p_g;
  if not found or coalesce((r.data->>'closed')::boolean, false) then raise exception 'gallery closed'; end if;
  if r.state->'photos'->>'sent' is not null then raise exception 'selection already sent'; end if;
  if not exists (select 1 from public.gallery_item where id = p_item and gallery_id = p_g and kind = 'photo') then
    raise exception 'unknown photo'; end if;
  if p_on then
    insert into public.gallery_pick (gallery_id, item_id) values (p_g, p_item) on conflict do nothing;
  else
    delete from public.gallery_pick where gallery_id = p_g and item_id = p_item;
  end if;
  return (select count(*) from public.gallery_pick where gallery_id = p_g);
end $$;

-- Add a note on an album page (x,y in %) or at a moment in the film (t in seconds).
create or replace function public.gallery_note_add(p_g text, p_item bigint, p_t numeric, p_x numeric, p_y numeric, p_body text)
returns bigint language plpgsql security definer set search_path = public as $$
declare r public.gallery; k text; rnd int; nid bigint;
begin
  select * into r from public.gallery where id = p_g;
  if not found or coalesce((r.data->>'closed')::boolean, false) then raise exception 'gallery closed'; end if;
  select kind into k from public.gallery_item where id = p_item and gallery_id = p_g;
  if k is null or k = 'photo' then raise exception 'unknown item'; end if;
  p_body := btrim(coalesce(p_body, ''));
  if length(p_body) < 1 or length(p_body) > 1000 then raise exception 'note length'; end if;
  if (select count(*) from public.gallery_note where gallery_id = p_g) >= 1500 then raise exception 'too many notes'; end if;
  if k = 'album' then
    if r.state->'album'->>'sent' is not null then raise exception 'album already sent'; end if;
    rnd := coalesce((r.state->'album'->>'round')::int, 1);
  else
    if r.state->'video'->>'sent' is not null then raise exception 'film notes already sent'; end if;
    rnd := coalesce((r.state->'video'->>'round')::int, 1);
  end if;
  insert into public.gallery_note (gallery_id, item_id, t, x, y, body, author, round)
  values (p_g, p_item, p_t, case when p_x is null then null else least(greatest(p_x,0),100) end,
          case when p_y is null then null else least(greatest(p_y,0),100) end, p_body, 'client', rnd)
  returning id into nid;
  return nid;
end $$;

-- Remove one of the client's own notes (only before sending).
create or replace function public.gallery_note_del(p_g text, p_note bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare r public.gallery; k text;
begin
  select * into r from public.gallery where id = p_g;
  if not found then return false; end if;
  select i.kind into k from public.gallery_note n join public.gallery_item i on i.id = n.item_id
   where n.id = p_note and n.gallery_id = p_g and n.author = 'client';
  if k is null then return false; end if;
  if k = 'album' and r.state->'album'->>'sent' is not null then return false; end if;
  if k = 'video' and r.state->'video'->>'sent' is not null then return false; end if;
  delete from public.gallery_note where id = p_note;
  return true;
end $$;

-- Tick a workflow step on the CCF job (only called from gallery_send below).
create or replace function public.gallery_tick(p_job text, p_step text, p_extra jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare st jsonb;
begin
  if p_job is null or p_job = '' then return; end if;
  st := jsonb_build_object('ts', public.gallery_now(), 'by', 'client', 'gallery', true) || coalesce(p_extra, '{}'::jsonb);
  update public.docs
     set data = data || jsonb_build_object(
           'steps', coalesce(data->'steps', '{}'::jsonb) || jsonb_build_object(p_step, st),
           'log',   coalesce(data->'log', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('ts', st->>'ts', 'by', 'client', 's', p_step))),
         updated_at = now()
   where path = 'co/ccf/jobs/' || p_job
     and not (coalesce(data->'steps', '{}'::jsonb) ? p_step);
end $$;
revoke all on function public.gallery_tick(text, text, jsonb) from public;

-- Send: 'photos' (final selection), 'album_ok' (album confirmed), 'album_changes', 'video'.
create or replace function public.gallery_send(p_g text, p_what text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.gallery; s jsonb; n int; rnd int; now_t text := public.gallery_now();
begin
  select * into r from public.gallery where id = p_g for update;
  if not found or coalesce((r.data->>'closed')::boolean, false) then raise exception 'gallery closed'; end if;
  s := r.state;
  if p_what = 'photos' then
    if s->'photos'->>'sent' is not null then return s; end if;
    select count(*) into n from public.gallery_pick where gallery_id = p_g;
    if n = 0 then raise exception 'no photos picked'; end if;
    s := s || jsonb_build_object('photos', jsonb_build_object('sent', now_t, 'count', n));
    perform public.gallery_tick(r.job_id, 'selected', jsonb_build_object('count', n));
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

revoke all on function public.gallery_open(text), public.gallery_pick_set(text, bigint, boolean),
  public.gallery_note_add(text, bigint, numeric, numeric, numeric, text), public.gallery_note_del(text, bigint),
  public.gallery_send(text, text) from public;
grant execute on function public.gallery_open(text), public.gallery_pick_set(text, bigint, boolean),
  public.gallery_note_add(text, bigint, numeric, numeric, numeric, text), public.gallery_note_del(text, bigint),
  public.gallery_send(text, text) to anon, authenticated;
grant execute on function public.gallery_now() to anon, authenticated;

-- 4. File storage for preview copies ----------------------------------------
-- Public bucket: a file can be opened only by someone who has its exact address,
-- and every address contains the gallery's secret id. Nobody can list the files.
insert into storage.buckets (id, name, public) values ('gallery', 'gallery', true)
on conflict (id) do update set public = true;
drop policy if exists "studio reads gallery files"   on storage.objects;
drop policy if exists "studio uploads gallery files" on storage.objects;
drop policy if exists "studio updates gallery files" on storage.objects;
drop policy if exists "studio deletes gallery files" on storage.objects;
create policy "studio reads gallery files"   on storage.objects for select to authenticated using (bucket_id = 'gallery');
create policy "studio uploads gallery files" on storage.objects for insert to authenticated with check (bucket_id = 'gallery');
create policy "studio updates gallery files" on storage.objects for update to authenticated using (bucket_id = 'gallery');
create policy "studio deletes gallery files" on storage.objects for delete to authenticated using (bucket_id = 'gallery');
