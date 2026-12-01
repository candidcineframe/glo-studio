-- GLO Studio v4: activity log (owner only) + client-gallery actions in the log.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run again.
-- If the owner email ever changes, change it in the two places marked OWNER below.

create table if not exists public.activity_log (
  id      bigint generated always as identity primary key,
  ts      timestamptz not null default now(),
  co      text,                 -- gd / ccf / gallery
  who     text,                 -- staff name, "Client" or "System"
  device  text,
  action  text not null,        -- e.g. "added bill", "ticked step", "error"
  detail  text
);
create index if not exists activity_log_ts on public.activity_log (ts desc);
alter table public.activity_log enable row level security;

drop policy if exists "anyone signed in writes log" on public.activity_log;
drop policy if exists "owner reads log"   on public.activity_log;
drop policy if exists "owner clears log"  on public.activity_log;
create policy "anyone signed in writes log" on public.activity_log for insert to authenticated
  with check (length(coalesce(detail,'')) < 2000 and length(action) < 200);
create policy "owner reads log"  on public.activity_log for select to authenticated
  using (lower(auth.jwt()->>'email') = 'vasanthan@msn.com');      -- OWNER
create policy "owner clears log" on public.activity_log for delete to authenticated
  using (lower(auth.jwt()->>'email') = 'vasanthan@msn.com');      -- OWNER
grant insert on public.activity_log to authenticated;
grant select, delete on public.activity_log to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Log what clients do in the gallery (they can't write to the log themselves).
create or replace function public.gallery_log(p_g text, p_action text, p_detail text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity_log (co, who, action, detail)
  select 'gallery', 'Client', p_action, coalesce(g.title, '') || coalesce(' · ' || p_detail, '') from public.gallery g where g.id = p_g;
  delete from public.activity_log where ts < now() - interval '35 days' and id % 50 = 0;  -- light self-cleaning
end $$;
revoke all on function public.gallery_log(text, text, text) from public;

create or replace function public.gallery_send_logged(p_g text, p_what text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s jsonb;
begin
  s := public.gallery_send(p_g, p_what);
  perform public.gallery_log(p_g, case p_what when 'photos' then 'client sent photo selection'
    when 'album_ok' then 'client confirmed album' when 'album_changes' then 'client sent album corrections'
    else 'client sent film notes' end,
    case p_what when 'photos' then (s->'photos'->>'count') || ' photos'
      when 'album_changes' then (s->'album'->>'notes') || ' notes' when 'video' then (s->'video'->>'notes') || ' notes' else null end);
  return s;
end $$;
revoke all on function public.gallery_send_logged(text, text) from public;
grant execute on function public.gallery_send_logged(text, text) to anon, authenticated;
