-- Throwaway-database test for setup-glo-gallery.sql (made-up people and PINs). Run: tests/glo-gallery.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role;
create schema auth; create schema extensions; create schema storage; create extension pgcrypto schema extensions;
create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('t.jwt', true),'')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
grant usage on schema auth, public, extensions, storage to anon, authenticated;
create table docs(path text primary key, coll text not null, data jsonb not null, ts text, updated_at timestamptz default now(), base_ver timestamptz);
grant select, insert, update, delete on docs to authenticated;
create table storage.objects(bucket_id text, name text); alter table storage.objects enable row level security; create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]); grant select, insert on storage.objects to authenticated;
create table activity_log(id bigserial, ts timestamptz default now(), co text, who text, device text, action text, detail text);
create table restricted_users(email text, company text, staff_id text);
create function my_staff() returns text language sql stable security definer as $$ select staff_id from public.restricted_users where email = lower(auth.jwt()->>'email') limit 1 $$;
create function can_read(p text) returns boolean language sql stable as $$ select true $$;
create function can_write(p text) returns boolean language sql stable as $$ select true $$;
create function _counter_ok(k text) returns boolean language sql as $$ select false $$;
-- the live clock trigger, shortened: same choice of time
create function att_server_time() returns trigger language plpgsql security definer set search_path = public as $$
declare dev timestamptz := (new.data->>'ts')::timestamptz; srv text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if coalesce(auth.role(),'') <> 'authenticated' then return new; end if;
  if abs(extract(epoch from now() - dev)) <= 180 then new.data := new.data || jsonb_build_object('ts', srv, 'srvTs', srv);
  else new.data := new.data || jsonb_build_object('srvTs', srv, 'clockOff', 1); end if;
  return new;
end $$;
create trigger docs_att_server_time before insert on docs for each row when (new.path ~ '^co/[^/]+/att/') execute function att_server_time();
insert into restricted_users values ('crew@x','ccf','c1');
insert into docs(path, coll, data) values
 ('co/gd/cfg/staff','co/gd/cfg','{"list":[{"id":"owner","name":"Boss","role":"owner","pin":"1111"},{"id":"a","name":"Anu","role":"counter","pin":"3333","phone":"077"},{"id":"b","name":"Bala","role":"studio","pin":"4444"},{"id":"m","name":"Mala","role":"accountant","pin":"6666"},{"id":"z","name":"Left","active":false,"pin":"9999"}]}'),
 ('co/ccf/cfg/team','co/ccf/cfg','{"list":[{"id":"c1","name":"Crew One","role":"staff","pin":"5555"},{"id":"f","name":"Helper","role":"freelancer"}]}');
\i setup-pin.sql
\i setup-read-limits.sql
\i setup-staff-apps.sql
\i setup-staff-apps.sql
update staff_pins set must_change = false where sid <> 'b';
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function ses(n text, e text default 'studio@x') returns void language sql as $$ select set_config('t.jwt', case when n = '' then '' else jsonb_build_object('sub','00000000-0000-0000-0000-000000000001','role','authenticated','email',e,'session_id',n)::text end, false) $$;
create function fails(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
\i setup-rec-lock.sql
\if :{?ai}
\i :ai
\endif
\if :{?desk}
\i :desk
\endif
\i setup-glo-gallery.sql
\i setup-glo-gallery.sql
\if :{?ai}
\i setup-glo-gallery-aistudio.sql
\i setup-glo-gallery-aistudio.sql
\endif
\set g aaaaaaaaaaaaaaaaaaaaaaaa
insert into docs(path, coll, data) values
 ('co/gd/orders/o1','co/gd/orders', jsonb_build_object('no','GD-0823','ts',to_char(now(),'YYYY-MM-DD'),'name','Mrs G','phone','0770000001','status','new','sub',41000,'total',36900,'disc','{"pct":10,"amt":4100}'::jsonb,'assignee','b',
   'pays','[{"amt":10000,"method":"Cash"},{"amt":500,"pending":true}]'::jsonb,'log','[]'::jsonb,'lines','[{"iid":"x","name":"Designed album","price":40000,"qty":1,"album":true},{"name":"Print","price":1000,"qty":1}]'::jsonb,'album','{"g":"aaaaaaaaaaaaaaaaaaaaaaaa","planned":25,"st":"new"}'::jsonb)),
 ('co/gd/orders/o2','co/gd/orders', jsonb_build_object('no','GD-0824','ts',to_char(now(),'YYYY-MM-DD'),'status','cancelled','album','{"g":"bbbbbbbbbbbbbbbbbbbbbbbb","planned":10}'::jsonb)),
 ('co/gd/orders/o3','co/gd/orders', '{"no":"GD-0825","status":"new","ts":"2026-01-01"}');
create function o(k text) returns text language sql security definer as $$ select data #>> string_to_array(k, '.') from public.docs where path = 'co/gd/orders/o1' $$;
create function pg(u text, k text default 'page', nm text default null) returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object('uid', u, 'kind', k, 'name', coalesce(nm, u || '.jpg'), 'path', 'aaaaaaaaaaaaaaaaaaaaaaaa/' || u || '.jpg', 'thumb', 'aaaaaaaaaaaaaaaaaaaaaaaa/' || u || '_t.jpg')) $$;

-- the customer before anything is ready
set role anon;
select ck('a wrong or odd code opens nothing', album_open('cccccccccccccccccccccccc') is null and album_open('x') is null and album_open(null) is null and album_open('%') is null);
select ck('a cancelled bill has no page', album_open('bbbbbbbbbbbbbbbbbbbbbbbb') is null);
select ck('the page opens before the photos are there', album_open(:'g')->>'no' = 'GD-0823' and album_open(:'g')->>'st' = 'new' and album_open(:'g')->'items' = '[]');
select ck('it never shows the phone number', album_open(:'g')::text !~ '0770000001');
select ck('no choosing yet', album_pick(:'g', 1, true)->>'error' = 'sent' and album_send(:'g','photos')->>'ok' = 'false' and album_send(:'g','ok',0)->>'ok' = 'false');
select ck('the tables are shut', fails('select * from glo_album') and fails('select * from glo_album_item') and fails('delete from glo_album_pick') and fails('select * from glo_album_note'));
select ck('staff functions are shut', fails($$select album_get('aaaaaaaaaaaaaaaaaaaaaaaa')$$) and fails($$select album_act('aaaaaaaaaaaaaaaaaaaaaaaa','ready')$$) and fails($$select album_put('aaaaaaaaaaaaaaaaaaaaaaaa','[]')$$));
reset role; set role authenticated;
select ses('s1');
select ck('no PIN: staff functions refuse', album_get(:'g')->>'error' = 'login' and album_act(:'g','ready')->>'error' = 'login' and album_put(:'g', pg('photo01','photo'))->>'error' = 'login');
select ck('staff cannot reach the tables either', fails('select * from glo_album') and fails('update glo_album set state = ''{}'''));
select ck('helpers are not reachable', fails('select _album_who()') and fails($$select _album_bill_set('o1','{}',null,null,'x','y')$$) and fails($$select _album_row('aaaaaaaaaaaaaaaaaaaaaaaa')$$));
select ses('s9'); reset role; update staff_pins set must_change = false; set role authenticated;
select pin_check('ccf','c1','5555',true);
select ck('Candid Cine Frame''s team is refused', album_get(:'g')->>'error' = 'login' and album_act(:'g','close')->>'error' = 'login' and album_off(:'g','{1}',true)->>'error' = 'login');
select ses('s1','crew@x');
select ck('a crew phone is refused', album_get(:'g')->>'error' = 'login');
select ck('and can''t put files', fails($$insert into storage.objects values ('glo-album','x')$$));
select ses('s1');
insert into storage.objects values ('glo-album', 'aaaaaaaaaaaaaaaaaaaaaaaa/x.jpg');
select pin_check('gd','b','4444',true);
\if :{?ai}
select ck('the list has the album, not the cancelled one, not other bills', (select jsonb_agg(j->>'no') from jsonb_array_elements(album_list()->'jobs') j) = '["GD-0823"]');
select ck('and no money or phone in it', album_list()::text !~ '(0770000001|40000|36900|"price")');
\endif
select ck('nothing to choose from yet', album_act(:'g','ready')->>'error' = 'photos');
select ck('bad files are refused', album_put(:'g','[{"uid":"zzzzzz","kind":"photo","name":"a","path":"other/a.jpg","thumb":"other/a.jpg"}]')->>'error' = 'details' and album_put(:'g','[]')->>'error' = 'details' and album_put('cccccccccccccccccccccccc', pg('photo01','photo'))->>'error' = 'album');
select album_put(:'g', pg('photo01','photo')); select album_put(:'g', pg('photo02','photo')); select album_put(:'g', pg('photo03','photo'));
select ck('a repeat adds nothing', album_put(:'g', pg('photo01','photo'))->>'ok' = 'true' and jsonb_array_length(album_get(:'g')->'items') = 3);
set role anon;
select ck('the customer sees them only when staff say ready', album_open(:'g')->'items' = '[]');
set role authenticated;
select ck('photos ready', album_act(:'g','ready')->>'ok' = 'true' and o('status') = 'selection' and o('album.st') = 'pick' and o('selTs') is not null);
set role anon;
select ck('three to choose from', jsonb_array_length(album_open(:'g')->'items') = 3);
select ck('nothing chosen can''t be sent', album_send(:'g','photos')->>'error' = 'none');
select ck('hearts', album_pick(:'g',1,true)->>'n' = '1' and album_pick(:'g',1,true)->>'n' = '1' and album_pick(:'g',3,true)->>'n' = '2' and album_pick(:'g',3,false)->>'n' = '1' and album_pick(:'g',3,true)->>'n' = '2' and album_pick(:'g',99,true)->>'error' = 'photo');
select ck('sent', album_send(:'g','photos')->>'ok' = 'true' and album_open(:'g')->>'st' = 'picked');
select ck('locked after sending', album_pick(:'g',1,false)->>'error' = 'sent' and album_send(:'g','photos')->>'ok' = 'true');
set role authenticated;
select ck('the bill knows', o('album.picks') = '2' and o('status') = 'progress' and o('log.1.by') = 'customer');
select ck('AI Studio gets the chosen ones', album_get(:'g','aistudio')->'picks' = '[1, 3]');
select ck('choose again', album_act(:'g','reopen')->>'ok' = 'true' and o('album.st') = 'pick');
set role anon; select album_send(:'g','photos'); set role authenticated;
select ck('a photo taken away is not counted, and comes back', album_off(:'g', array[1::bigint], true)->>'n' = '1' and jsonb_array_length(album_open(:'g')->'picks') = 1 and album_off(:'g', array[1::bigint], false)->>'n' = '1' and jsonb_array_length(album_open(:'g')->'picks') = 2);
-- pages
select ck('no pages, no preview', album_act(:'g','preview','{"sheets":30}')->>'error' = 'pages' and album_act(:'g','pages')->>'error' = 'pages');
select ck('sheets and price are checked', album_act(:'g','preview','{"sheets":0}')->>'error' = 'details' and album_act(:'g','preview','{"sheets":"x"}')->>'error' = 'details' and album_act(:'g','preview','{"sheets":30,"price":-5}')->>'error' = 'details' and album_act(:'g','preview','{"sheets":30,"price":0}')->>'error' = 'details');
select album_put(:'g', pg('page_r1_01','page','01.jpg')); select album_put(:'g', pg('page_r1_02','page','02.jpg'));
set role anon; select ck('pages stay hidden until they are sent', jsonb_array_length(album_open(:'g')->'items') = 3 and album_open(:'g')->'album' = '{}'); set role authenticated;
select ck('the counter hears that pages wait', album_act(:'g','pages','{}','aistudio')->>'ok' = 'true' and o('album.pgs')::int > 0 and o('status') = 'progress' and o('album.st') = 'picked');
select ck('preview goes out', album_act(:'g','preview','{"sheets":30,"price":46000,"msg":"Five more"}')->>'ok' = 'true' and o('status') = 'approval' and o('album.st') = 'check' and o('log.5.note') ~ 'planned 25 sheets, now 30 · price 40000 → 46000');
select ck('and not any more once sent', o('album.pgs') = '0');
select ck('the bill has not changed yet', o('total') = '36900' and o('lines.0.price') = '40000');
select ck('AI Studio sees no price', album_get(:'g','aistudio')::text !~ '46000' and album_get(:'g')::text ~ '46000');
\if :{?ai}
select ck('nor in the list', album_list()::text !~ '46000');
\endif
set role anon;
select ck('the customer sees sheets, price, new total and what is paid', album_open(:'g')->'album'->>'sheets' = '30' and album_open(:'g')->'album'->'bill' = '{"album":46000,"disc":4700,"total":42300,"paid":10000}');
select ck('notes', album_note(:'g',5,50,120,'Bigger please')->>'ok' = 'true' and album_open(:'g')->'notes'->0->>'y' = '100' and album_note(:'g',1,1,1,'x')->>'error' = 'page' and album_note(:'g',5,1,1,'  ')->>'error' = 'note' and album_note(:'g',5,1,1,repeat('x',501))->>'error' = 'note');
select album_note(:'g',6,null,null,'second');
select ck('a note for the whole page has no place', (select album_note(:'g',6,null,null,'Whole page')->>'ok') = 'true');
select ck('and stays without one', (select x->>'x' is null and x->>'y' is null and x->>'round' = '1' from jsonb_array_elements(album_open(:'g')->'notes') x where x->>'body' = 'Whole page'));
select ck('and can be taken back', (select album_note_del(:'g',(x->>'id')::bigint)->>'ok' = 'true' from jsonb_array_elements(album_open(:'g')->'notes') x where x->>'body' = 'Whole page'));
select ck('take one back', album_note_del(:'g',2)->>'ok' = 'true' and album_note_del(:'g',99)->>'ok' = 'false' and jsonb_array_length(album_open(:'g')->'notes') = 1);
select ck('changes asked', album_send(:'g','changes',1)->>'ok' = 'true' and album_note(:'g',5,1,1,'late')->>'error' = 'sent' and album_note_del(:'g',1)->>'ok' = 'false');
select ck('can''t accept after that', album_send(:'g','ok',1)->>'ok' = 'false' and o('total') = '36900');
set role authenticated;
select ck('back to the designer', o('album.st') = 'changes' and o('status') = 'progress' and o('album.notes') = '1');
select album_put(:'g', pg('page_r2_01','page','01.jpg'));
select ck('only the changed page is new', album_act(:'g','preview','{"sheets":28,"price":44000.50,"keep":true}')->>'ok' = 'true');
set role anon;
select ck('two pages again, the new 01 and the old 02', (select jsonb_agg(x->>'path' order by x->>'name') from jsonb_array_elements(album_open(:'g')->'items') x where x->>'kind' = 'page') = '["aaaaaaaaaaaaaaaaaaaaaaaa/page_r2_01.jpg","aaaaaaaaaaaaaaaaaaaaaaaa/page_r1_02.jpg"]' and album_open(:'g')->'notes' = '[]');
select ck('an old screen can''t accept the new price', album_send(:'g','ok',1)->>'error' = 'round' and o('total') = '36900');
select ck('accepted', album_send(:'g','ok',2)->>'ok' = 'true' and album_send(:'g','ok',2)->>'ok' = 'true');
select ck('the bill follows, once', o('total') = '40500.50' and o('sub') = '45000.50' and o('disc.amt') = '4500' and o('lines.0.price') = '44000.50' and o('lines.1.price') = '1000' and o('album.sheets') = '28' and o('album.st') = 'ok');
reset role;
select ck('one line in the history, by the customer', (select count(*) from docs, jsonb_array_elements(data->'log') l where path = 'co/gd/orders/o1' and l->>'by' = 'customer' and l->>'note' ~ 'accepted 28 sheets · bill 36900 → 40500.50') = 1);
select ck('payments untouched', (select jsonb_array_length(data->'pays') from docs where path = 'co/gd/orders/o1') = 2);
set role authenticated;
-- the same pages again with a new price; printing without a yes is allowed and noted
select ck('send again', album_act(:'g','preview','{"sheets":28,"price":45000}')->>'ok' = 'true' and o('album.st') = 'check');
select ck('print without a yes', album_act(:'g','print')->>'ok' = 'true' and o('album.st') = 'print');
reset role; select ck('is written down', (select data->'log'->-1->>'note' from docs where path = 'co/gd/orders/o1') ~ 'WITHOUT'); set role authenticated;
select ck('close the link', album_act(:'g','close')->>'ok' = 'true');
set role anon; select ck('closed', album_open(:'g') = '{"closed":true}' and album_pick(:'g',1,true)->>'error' = 'closed' and album_send(:'g','ok',3)->>'error' = 'closed'); set role authenticated;
select ck('and open', album_act(:'g','open')->>'ok' = 'true' and album_open(:'g')->>'no' = 'GD-0823');
select ck('odd acts', album_act(:'g','xx')->>'error' = 'what' and album_act(:'g','note','{"id":1,"done":true}')->>'ok' = 'true' and (album_get(:'g')->'notes'->0->>'done')::boolean);
select ck('only the owner removes the pictures', album_act(:'g','wipe')->>'error' = 'no');
\if :{?ai}
-- AI Studio
select ck('start work', album_work('gd:o1', true, 'aistudio')->>'ok' = 'true' and album_list()->'jobs'->0->'live' = '["Bala"]' and album_work('gd:o3', true)->>'error' = 'album' and album_work('o1', true)->>'error' = 'album' and album_work('gd:o2', true)->>'error' = 'album');
select ck('stop work', album_work('gd:o1', false)->>'ok' = 'true' and album_list()->'jobs'->0->'live' = '[]');
select ck('folder', album_folder('gd:o1','Mac','/Volumes/A/GD-0823')->>'ok' = 'true' and album_folder('gd:o1','Mac','x')->>'error' = 'folder' and album_folder('gd:o3','Mac','/x')->>'error' = 'album' and album_list()->'jobs'->0->'folders'->0->>'path' = '/Volumes/A/GD-0823');
\endif
select pin_check('gd','owner','1111',true);
select ck('the owner removes them and gets the file list', jsonb_array_length(album_act(:'g','wipe')->'files') = 12);
select ck('hearts and names stay', jsonb_array_length(album_get(:'g')->'picks') = 2 and album_get(:'g')->'items'->0->>'name' = 'photo01.jpg' and album_get(:'g')->'items'->0->>'path' is null);
reset role; update docs set data = data || '{"status":"delivered"}' where path = 'co/gd/orders/o1'; set role authenticated;
select album_act(:'g','reopen'); select ck('delivered stays delivered', o('status') = 'delivered');
-- Google Drive folder
reset role; insert into docs(path, coll, data) values ('co/gd/orders/o4','co/gd/orders', jsonb_build_object('no','GD-0826','ts',to_char(now(),'YYYY-MM-DD'),'status','new','lines','[]'::jsonb,'log','[]'::jsonb,'album','{"g":"dddddddddddddddddddddddd","planned":20,"st":"new"}'::jsonb));
\set h dddddddddddddddddddddddd
create function dp(u text, k text default 'photo') returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object('uid', u, 'kind', k, 'name', u || '.jpg', 'section', 'Morning', 'path', 'dddddddddddddddddddddddd/photo/' || u || '.jpg', 'thumb', 'dddddddddddddddddddddddd/photo/' || u || '_t.jpg', 'sort', 1)) $$;
set role authenticated;
select ck('folder: only a Google Drive folder link', album_act(:'h','drive','{"link":"https://example.com/drive/folders/abcdefghijkl"}')->>'error' = 'folder' and album_act(:'h','drive','{"link":"javascript:https://drive.google.com/drive/folders/abcdefghijkl"}')->>'error' = 'folder');
select ck('folder saved', album_act(:'h','drive','{"link":"https://drive.google.com/drive/folders/abcdefghijkl?usp=sharing"}')->>'ok' = 'true' and album_get(:'h')->'state'->'drive'->>'link' like '%abcdefghijkl%');
select ck('staff cannot call the copier', fails('select album_drive_jobs()') and fails($$select album_drive_put('dddddddddddddddddddddddd','[]')$$) and fails($$select _album_add(null,'[]','x')$$));
set role anon;
select ck('nor a customer, who never sees the folder', fails('select album_drive_jobs()') and fails($$select album_drive_put('dddddddddddddddddddddddd','[]')$$) and album_open(:'h')::text !~ 'google');
reset role; grant usage on schema public to service_role; set role service_role;
select ck('the copier gets this album only', jsonb_array_length(album_drive_jobs()) = 1 and album_drive_jobs()->0->>'no' = 'GD-0826' and album_drive_jobs()->0->'have' = '[]');
select ck('photos only, in the album''s own place', album_drive_put(:'h', dp('d-page01','page'))->>'error' = 'details' and album_drive_put(:'h', '[{"uid":"d-xxxx01","kind":"photo","name":"a","path":"other/a.jpg","thumb":"other/a.jpg"}]')->>'error' = 'details');
select ck('two photos copied', album_drive_put(:'h', dp('d-photo1'))->>'ok' = 'true' and album_drive_put(:'h', dp('d-photo2'), '{"seen":2,"added":2,"failed":0}')->>'ok' = 'true');
select ck('it knows what is there', album_drive_jobs()->0->'have' ? 'Morning|d-photo1.jpg');
reset role; select ck('the bill says so', data->'album'->>'got' = '2' and data->>'status' = 'new' and data->'log'->0->>'note' like '%2 photos copied from Google Drive') from docs where path = 'co/gd/orders/o4';
set role authenticated;
select ck('staff see the last copy', album_get(:'h')->'state'->'drive'->>'seen' = '2' and album_get(:'h')->'state'->'drive'->>'at' is not null and album_act(:'h','ready')->>'ok' = 'true');
set role anon; select album_pick(:'h', (album_open(:'h')->'items'->0->>'id')::bigint, true); select album_send(:'h','photos');
set role service_role; select ck('after the choice nothing is added', album_drive_jobs() = '[]' and album_drive_put(:'h', dp('d-photo3'))->>'error' = 'sent');
set role authenticated; select ck('folder removed', album_act(:'h','drive','{"link":""}')->>'ok' = 'true' and not (album_get(:'h')->'state' ? 'drive'));
