-- Throwaway-database test for setup-album-choice.sql (made-up people). Run: tests/album-choice.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create function auth.role() returns text language sql stable as $$ select nullif(current_setting('t.role', true), '') $$; grant usage on schema auth to anon, authenticated;
create schema storage; create table storage.buckets(id text primary key, name text, public boolean); create table storage.objects(bucket_id text, name text); alter table storage.objects enable row level security;
create table docs(path text primary key, data jsonb, updated_at timestamptz); create table activity_log(id bigserial, co text, who text, action text, detail text, ts timestamptz default now());
\i setup-gallery.sql
create function gallery_log(p_g text, p_action text, p_detail text) returns void language plpgsql security definer set search_path = public as $$ begin insert into activity_log(co, who, action, detail) select 'gallery', 'Client', p_action, p_detail; end $$;
create function album_brand(p text) returns jsonb language sql as $$ select '{}'::jsonb $$;
create function gallery_send_logged(p_g text, p_what text) returns jsonb language sql security definer as $$ select public.gallery_send(p_g, p_what) $$;
grant execute on function gallery_send_logged(text, text) to anon, authenticated;
insert into docs values ('co/ccf/jobs/j1', '{"steps":{"notified":{"link":"https://drive.example/x"}}}');
insert into gallery(id, job_id, title, client, data) values ('g-made-up-gallery-0001', 'j1', 'Priya & Arun', 'Mrs. Mother', '{"sheetPrice":1000,"open":{}}'), ('g-made-up-gallery-0002', 'j2', 'Other', null, '{}');
insert into gallery_item(gallery_id, kind, name, path, sort) select 'g-made-up-gallery-0001', 'photo', 'IMG_'||n||'.jpg', 'x/'||n||'.jpg', n from generate_series(1, 10) n;
insert into gallery_item(gallery_id, kind, name, path, sort) values ('g-made-up-gallery-0002', 'photo', 'A.jpg', 'y/1.jpg', 1);
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function er(q text) returns text language plpgsql as $$ begin execute q; return 'none'; exception when others then return sqlerrm; end $$;
create function g() returns text language sql immutable as $$ select 'g-made-up-gallery-0001' $$;
create function marks() returns text language sql security definer as $$ select string_agg(item_id::text, ',' order by item_id) from gallery_pick where gallery_id = g() $$;
create function ours(k text) returns text language sql security definer as $$ select state->'ours'->>k from gallery where id = g() $$;
-- a heart from before this script
select gallery_pick_set(g(), 9, true);
\i setup-album-choice.sql
\i setup-album-choice.sql
select ck('an old heart counts as the couple''s', (select by from gallery_pick where item_id = 9) = 'client');
grant select on all tables in schema public to authenticated;
set role anon; set t.role = 'anon';
select ck('without our choice the page gets what it got before', not (gallery_open(g()) ? 'album') and gallery_open(g())->'g'->>'client' = 'Mrs. Mother' and not (gallery_open(g())->'items'->0 ? 'ours') and gallery_open(g())->'links'->>'notified' is not null);
select ck('a customer cannot save our choice', er($$select gallery_ours_save(g(), '{1}', null, true)$$) like 'permission denied%');
select ck('a customer cannot read or write the record', er('select * from gallery_change') like 'permission denied%' and er($$insert into gallery_change(gallery_id,item_id,picked,by) values (g(),1,true,'client')$$) like 'permission denied%');
reset role;
set role authenticated; set t.role = 'authenticated';
select gallery_ours_save(g(), '{1,2,3,4}', '{"spreads":[1],"names":{"1":"secret"}}', false, 'des');
select ck('saved, not shown yet: the couple sees nothing of it', marks() = '9' and not (gallery_open(g()) ? 'album') and gallery_open(g())::text not like '%"ours"%');
select ck('nothing chosen cannot be shown', er($$select gallery_ours_save(g(), '{}', null, true)$$) = 'no photos chosen');
select gallery_ours_save(g(), '{1,2,3,4}', '{"spreads":[1],"names":{"1":"secret"}}', true, 'des');
select ck('shown: ours are marked, their own heart stays', marks() = '1,2,3,4,9' and ours('count') = '4' and ours('out') = '0' and ours('in') = '1');
select ck('the page gets our marks and the layout', (select count(*) from jsonb_array_elements(gallery_open(g())->'items') x where x ? 'ours') = 4 and gallery_open(g())->'album'->'spreads' is not null and not (gallery_open(g())->'album' ? 'names'));
select ck('photos of another gallery cannot be ours', (gallery_ours_save(g(), '{1,2,3,4,11}', null, true)->'ours'->>'count') = '4' and not (select i.ours from gallery_item i where id = 11));
select ck('signed in, the record can be read but not changed', er('delete from gallery_change') like 'permission denied%' and er('select * from gallery_change') = 'none');
reset role;
set role anon; set t.role = 'anon';
select ck('taken out', gallery_pick_set(g(), 2, false) = 4 and ours('out') = '1' and ours('last') is not null);
select ck('added', gallery_pick_set(g(), 7, true) = 5 and ours('in') = '2');
select ck('the same tap twice is one change', gallery_pick_set(g(), 7, true) = 5);
reset role;
select ck('every change is written down once', (select string_agg(item_id || case when picked then '+' else '-' end || by, ' ' order by id) from gallery_change where gallery_id = g()) = '2-client 7+client');
set role authenticated; set t.role = 'authenticated';
select gallery_ours_save(g(), '{1,3,5}', null, true, 'des');
select ck('we change ours later: 4 goes, 5 comes, theirs stay', marks() = '1,3,5,7,9');
select gallery_ours_save(g(), '{1,2,3,5}', null, true, 'des');
select ck('what the couple took out does not come back through us', marks() = '1,3,5,7,9' and ours('out') = '1');
select gallery_ours_save(g(), '{1,3,5,7}', null, true, 'des'); select gallery_ours_save(g(), '{1,3,5}', null, true, 'des');
select ck('what the couple marked stays when we drop it', marks() = '1,3,5,7,9');
reset role; set role anon; set t.role = 'anon';
select gallery_pick_set(g(), 1, false); select gallery_pick_set(g(), 1, true);
select ck('chosen again', marks() = '1,3,5,7,9' and ours('out') = '0');
select gallery_pick_set(g(), 3, false);
select ck('sent with the numbers', (gallery_send_logged(g(), 'photos')->'photos') - 'sent' = '{"count":4,"out":1,"in":2}');
select ck('after sending nothing changes', er($$select gallery_pick_set(g(), 3, true)$$) = 'selection already sent');
reset role; select ck('job and log know it', (select data->'steps'->'selected'->>'out' from docs) = '1' and (select detail from activity_log) = '4 photos (1 of ours taken out, 2 added)');
set role authenticated; set t.role = 'authenticated'; select ck('after sending ours is closed too', er($$select gallery_ours_save(g(), '{1}', null, true)$$) = 'selection already sent'); reset role;
-- links that only look
set role anon; set t.role = 'anon';
select ck('a look link before the couples'' script: closed', gallery_open('look-abc') is null); reset role;
create function gallery_look(p_g text) returns text language sql stable security definer set search_path = public as $$ select case when p_g = 'look-abc' then g() end $$; revoke all on function gallery_look(text) from public;
set role anon;
select ck('look: photos only', (select a->>'look' = 'true' and a->'picks' = '[]' and a->'links' = '{}' and a->'g'->'state' = '{}' and a->'g'->>'client' is null and jsonb_array_length(a->'items') = 10 and not a ? 'album' and a::text not like '%' || g() || '%' and a::text not like '%sheetPrice%' from gallery_open('look-abc') a));
select ck('look: another key is closed', gallery_open('look-zzz') is null);
select ck('look: nothing can be changed', er($$select gallery_pick_set('look-abc', 1, false)$$) = 'gallery closed' and er($$select gallery_send_logged('look-abc', 'photos')$$) = 'gallery closed' and er($$select gallery_send('look-abc', 'album_ok')$$) = 'gallery closed' and er($$select gallery_note_add('look-abc', 1, null, 1, 1, 'x')$$) = 'gallery closed' and not gallery_note_del('look-abc', 1));
select ck('a gallery without our choice works as before', gallery_pick_set('g-made-up-gallery-0002', 11, true) = 1 and (gallery_send_logged('g-made-up-gallery-0002', 'photos')->'photos') - 'sent' = '{"count":1}');
