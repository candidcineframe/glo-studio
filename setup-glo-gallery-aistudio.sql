-- GLO album gallery, the part for AI Studio: the list of albums, who is working on one, and where its folder is.
-- NOT FOR THE LIVE DATABASE YET. It uses _desk_me(), _desk_name(), work_live and job_folders of setup-ai-studio.sql, which never goes live;
-- first it has to be moved onto the staff login of the CCF AI STUDIO project. Run after setup-glo-gallery.sql (throwaway test databases only).

-- Every album of the last p_days days, with its place in the work. Never a price, a phone number or a payment.
create or replace function public.album_list(p_days int default 200) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me text := public._album_who();
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  return jsonb_build_object('ok', true, 'me', me, 'jobs', coalesce((select jsonb_agg(jsonb_build_object('id', 'gd:' || x.oid, 'g', x.g, 'no', x.d->>'no', 'name', coalesce(x.d->>'name', ''), 'status', x.d->>'status',
      'st', coalesce(x.d->'album'->>'st', 'new'), 'planned', x.d->'album'->'planned', 'sheets', x.d->'album'->'sheets', 'due', x.d->>'due', 'details', coalesce(x.d->>'details', ''), 'who', x.d->>'assignee', 'whoName', public._desk_name(x.d->>'assignee'),
      'photos', (select count(*) from public.glo_album_item i where i.g = x.g and i.kind = 'photo' and not i.off),
      'picks', (select count(*) from public.glo_album_pick p join public.glo_album_item i on i.id = p.item_id and not i.off where p.g = x.g), 'state', coalesce(a.state, '{}') #- '{album,price}',
      'folders', (select coalesce(jsonb_agg(jsonb_build_object('device', f.device, 'path', f.path) order by f.at desc), '[]') from public.job_folders f where f.job = 'gd:' || x.oid),
      'live', (select coalesce(jsonb_agg(public._desk_name(w.sid) order by w.since), '[]') from public.work_live w where w.job = 'gd:' || x.oid and w.since > now() - interval '18 hours')) order by x.d->>'due')
    from (select split_part(path, '/', 4) oid, data d, data->'album'->>'g' g from public.docs where coll = 'co/gd/orders' and data ? 'album' and data->>'status' <> 'cancelled'
      and data->>'ts' >= to_char(now() - make_interval(days => least(greatest(p_days, 1), 800)), 'YYYY-MM-DD')) x left join public.glo_album a on a.g = x.g), '[]'));
end $$;

-- AI Studio: "I am working on this album" (or not any more), and where its folder is on a Mac. p_job = gd:<bill id>
create or replace function public.album_work(p_job text, p_on boolean, p_src text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me(); d jsonb;
begin
  if s.session_id is null or s.co <> 'gd' then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  select data into d from public.docs where path = 'co/gd/orders/' || substr(p_job, 4) and p_job like 'gd:%' and data ? 'album' and data->>'status' <> 'cancelled';
  if d is null then return jsonb_build_object('ok', false, 'error', 'album'); end if;
  if not coalesce(p_on, true) then delete from public.work_live where co = s.co and sid = s.sid and job = p_job; return jsonb_build_object('ok', true); end if;
  insert into public.work_live as w (co, sid, job, part, since, src) values (s.co, s.sid, p_job, 'album', now(), left(p_src, 40))
    on conflict (co, sid) do update set job = excluded.job, part = excluded.part, since = excluded.since, src = excluded.src;
  if d->>'status' = 'new' then perform public._album_bill_set(substr(p_job, 4), '{}', null, 'progress', s.sid, 'album: started in AI Studio'); end if;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.album_folder(p_job text, p_device text, p_path text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me text := public._album_who();
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if not (p_job like 'gd:%' and exists (select 1 from public.docs where path = 'co/gd/orders/' || substr(p_job, 4) and data ? 'album')) then return jsonb_build_object('ok', false, 'error', 'album'); end if;
  if coalesce(p_path, '') !~ '^(/|[A-Za-z]:\\|\\\\)' or length(p_path) > 1000 or length(coalesce(p_device, '')) not between 1 and 80 then return jsonb_build_object('ok', false, 'error', 'folder'); end if;
  insert into public.job_folders(job, device, path, by) values (p_job, p_device, p_path, me) on conflict (job, device) do update set path = excluded.path, by = excluded.by, at = now();
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.album_list(int), public.album_work(text, boolean, text), public.album_folder(text, text, text) from public, anon, authenticated;
grant execute on function public.album_list(int), public.album_work(text, boolean, text), public.album_folder(text, text, text) to authenticated;
