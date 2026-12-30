-- Candid Cine Frame: films on the customer's one link (30 Dec 2026). Safe to run again.
-- Run LAST: after setup-one-link.sql and setup-album-choice.sql, and again whenever one of the scripts that make gallery_open is run again.
-- The Highlight opens with the link. A film ticked "Private" in GLO Books (gallery.data.films[id].lock) opens with the couple's one PIN.
-- Its address is sent only after that check: an unlisted film opens for anyone who has the address.
-- To swap the check later (a PIN of its own for the full film), change only gallery_films().
do $$ begin
  if position('_gallery_open_all' in pg_get_functiondef('public.gallery_open(text)'::regprocedure)) = 0 then
    drop function if exists public._gallery_open_all(text);
    alter function public.gallery_open(text) rename to _gallery_open_all;
  end if;
end $$;
revoke all on function public._gallery_open_all(text) from public, anon, authenticated;

-- As before, but a private film comes without any address: only its name, event and that it is locked.
create or replace function public.gallery_open(p_g text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public._gallery_open_all(p_g); gid text := p_g; F jsonb; i record;   -- _gallery_open_all: the function of setup-gallery.sql or later
begin
  if r is null then return null; end if;
  if p_g like 'look-%' then gid := public.gallery_look(p_g); end if;
  select data->'films' into F from public.gallery where id::text = gid;
  -- who only looks: no hidden films, and which films are finished, so that nothing waits for an answer from them
  if p_g like 'look-%' and F is not null then
    r := jsonb_set(r, '{items}', (select coalesce(jsonb_agg(x order by n), '[]') from jsonb_array_elements(r->'items') with ordinality e(x,n) where x->>'kind' <> 'video' or coalesce(F->(x->>'id')->>'off','') <> 'true'));
    if r->'g'->'data' is not null then r := jsonb_set(r, '{g,data,films}', (select coalesce(jsonb_object_agg(k, jsonb_strip_nulls(jsonb_build_object('done', v->'done', 'len', v->'len', 'ch', v->'ch', 'lock', v->'lock', 'hd', v->'hd', 'pic', v->'pic'))), '{}') from jsonb_each(F) e(k,v) where coalesce(v->>'off','') <> 'true')); F := r#>'{g,data,films}'; end if;
  end if;
  if F is null or not jsonb_path_exists(F, '$.*.lock ? (@ == true)') then return r; end if;
  r := jsonb_set(r, '{items}', (select coalesce(jsonb_agg(case when x->>'kind' = 'video' and (F->(x->>'id')->>'lock') = 'true'
        then (x - 'url' - 'path' - 'thumb') || '{"lock":true}' else x end order by n), '[]') from jsonb_array_elements(r->'items') with ordinality e(x,n)));
  if r#>'{g,data,films}' is not null then
    r := jsonb_set(r, '{g,data,films}', (select jsonb_object_agg(k, case when v->>'lock' = 'true' then v - 'hd' - 'uhd' - 'dl' - 'pic' - 'xml' else v - 'xml' end) from jsonb_each(F) e(k,v)));
  end if;
  -- the film links kept on the job are the full film too
  if r ? 'links' then r := jsonb_set(r, '{links}', (r->'links') - 'vpreview' - 'vdelivered'); end if;
  return r;
end $$;
revoke all on function public.gallery_open(text) from public;
grant execute on function public.gallery_open(text) to anon, authenticated;

-- The private films of a gallery: for the couple with their PIN (wrong ones are counted as on their page), or for a "Can edit" link.
create or replace function public.gallery_films(p_g text, p_pin text default '', p_key text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare g public.gallery; c text; ok text;
begin
  select * into g from public.gallery where id::text = p_g;
  if not found or coalesce(p_g,'') = '' or coalesce((g.data->>'closed')::boolean, false) then return jsonb_build_object('error','closed'); end if;
  select code into c from public.couple_links where job_id = g.job_id and active limit 1;
  if c is null then return jsonb_build_object('error','nolink'); end if;
  if not exists (select 1 from public.couple_share where key = p_key and code = c and kind = 'admin' and removed_at is null) then
    ok := public.couple_check(c, coalesce(p_pin,''));
    if ok is null or ok like '!%' then return jsonb_build_object('error', coalesce(substr(ok,2),'closed')); end if;
  end if;
  return jsonb_build_object('films', coalesce((select jsonb_object_agg(i.id::text, jsonb_strip_nulls(jsonb_build_object('url', i.url, 'path', i.path, 'thumb', i.thumb,
      'hd', f->'hd', 'uhd', f->'uhd', 'dl', f->'dl', 'pic', f->'pic')))
    from public.gallery_item i, lateral (select g.data->'films'->(i.id::text) f) x where i.gallery_id = g.id and i.kind = 'video' and f->>'lock' = 'true'), '{}'));
end $$;
revoke all on function public.gallery_films(text,text,text) from public;
grant execute on function public.gallery_films(text,text,text) to anon, authenticated;

-- "The Highlight opens with the link": finished open films, shown beside the PIN. Only where another film of that gallery is private, so nothing changes
-- for couples from before. No gallery name in it: uploaded files only from the newer separate folder.
create or replace function public.couple_highlight(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('name', i.name, 'url', coalesce(nullif(f->>'hd',''), i.url), 'path', case when coalesce(g.data->>'dir','') <> '' then i.path end)) order by i.sort, i.id), '[]')
    from public.couple_links l join public.gallery g on g.job_id = l.job_id join public.gallery_item i on i.gallery_id = g.id and i.kind = 'video',
      lateral (select g.data->'films'->(i.id::text) f) x
   where l.code = p_code and l.active and not coalesce((g.data->>'closed')::boolean, false) and coalesce(g.data->'open'->>'video','') <> 'false'
     and jsonb_path_exists(g.data, '$.films.*.lock ? (@ == true)') and f->>'done' = 'true' and coalesce(f->>'lock','') <> 'true' and coalesce(f->>'off','') <> 'true'
     and (coalesce(nullif(f->>'hd',''), i.url) is not null or coalesce(g.data->>'dir','') <> '') $$;
revoke all on function public.couple_highlight(text) from public;
grant execute on function public.couple_highlight(text) to anon, authenticated;

select 'films are ready: ' || count(*) || ' of 4 functions' as result from pg_proc where pronamespace = 'public'::regnamespace and proname in ('gallery_open','_gallery_open_all','gallery_films','couple_highlight');
/* undo: drop function public.gallery_open(text); alter function public._gallery_open_all(text) rename to gallery_open;
grant execute on function public.gallery_open(text) to anon, authenticated; drop function public.gallery_films(text,text,text), public.couple_highlight(text); */
