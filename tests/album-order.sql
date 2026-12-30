-- Throwaway-database test for setup-album-order.sql (made-up client). Run: tests/album-order.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role bypassrls;
create schema extensions; create extension pgcrypto schema extensions;
create schema storage; create table storage.buckets(id text primary key, name text, public boolean); create table storage.objects(id int, bucket_id text); alter table storage.objects enable row level security;
grant usage on schema public, extensions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated;       -- as Supabase does
alter default privileges in schema public grant execute on functions to anon, authenticated;
create table docs(path text primary key, coll text, data jsonb, ts text, updated_at timestamptz default now()); alter table docs enable row level security;
create function pin_who() returns text language sql stable as $$ select coalesce(current_setting('t.who', true), '') $$;
insert into docs(path, coll, data) values
 ('co/ccf/cfg/settings', 'co/ccf/cfg', '{"invoiceBank":"SAMPLE BANK LINE","invEditors":["acc"],"extraSheet":3000}'),
 ('co/ccf/jobs/ja', 'co/ccf/jobs', '{"no":901,"title":"Sample album","client":"Sample Co","notes":"SECRET-NOTE","kind":"out","steps":{},"team":{"album":"SECRET-TEAM"}}'),
 ('co/ccf/jobs/jb', 'co/ccf/jobs', '{"no":902,"title":"OTHER-JOB","client":"OTHER-CLIENT","kind":"out","steps":{}}'),
 ('co/ccf/money/jb', 'co/ccf/money', '{"total":777777,"invoiceNo":9,"pays":[]}');
\i setup-gallery.sql
\i setup-album-order.sql
\i setup-album-order.sql
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function a() returns text language sql immutable as $$ select 'aaaaaaaaaaaaaaaaaaaaaaaaaaaa' $$;
create function c(act text, p jsonb default '{}', pin text default '482913') returns jsonb language sql as $$ select album_link_client(a(), pin, act, p) $$;
create function s(act text, p jsonb default '{}') returns jsonb language sql as $$ select album_link_staff(act, p || '{"job":"ja"}') $$;
create function sv(q jsonb) returns jsonb language sql as $$ select album_link_staff('save', jsonb_build_object('job','ja','rev',(select rev from album_link where job_id='ja'),'d',(select d from album_link where job_id='ja') || q)) $$;

select ck('no sign-in, no studio side', album_link_staff('list')->>'error' = 'signin');
set t.who = 'staff|ctr'; select ck('not for staff', album_link_staff('list')->>'error' = 'rights');
set t.who = 'crew|cam'; select ck('not for crew', album_link_staff('list')->>'error' = 'rights');
set t.who = 'manager|other'; select ck('not for a manager the owner did not allow', album_link_staff('list')->>'error' = 'rights');
set t.who = 'manager|acc'; select ck('for the manager the owner allows', album_link_staff('list')->'list' = '[]');
set t.who = 'owner|own';
select ck('no link for a job that is not there', album_link_staff('make', '{"job":"zz","code":"aaaaaaaaaaaaaaaaaaaaaaaaaaaa","pin":"482913","d":{}}')->>'error' = 'job');
select ck('short codes and easy forms refused', s('make', '{"code":"short","pin":"482913","d":{}}')->>'error' = 'bad' and s('make', '{"code":"aaaaaaaaaaaaaaaaaaaaaaaaaaaa","pin":"12","d":{}}')->>'error' = 'bad');
select ck('link made', jsonb_array_length(s('make', '{"code":"aaaaaaaaaaaaaaaaaaaaaaaaaaaa","pin":"482913","d":{"no":"Q1","client":"Sample Co","title":"Sample album","p":{"rate":100,"fee":500,"crate":80,"cfee":400},"copies":0,"sheets":12,"disc":50,"log":[{"x":"SECRET-LOG"}],"valid":""}}')->'list') = 1);
select ck('a second one for the same job changes nothing', s('make', '{"code":"bbbbbbbbbbbbbbbbbbbbbbbbbbbb","pin":"111111","d":{}}')->'list'->0->>'code' = a());

-- what somebody outside can reach
set role anon;
select ck('the page opens with code and PIN', c('open')->>'client' = 'Sample Co');
select ck('nothing private in it', c('open')::text !~ 'SECRET|OTHER|777777|482913|SAMPLE BANK|"ja"|901');
select ck('sheets and discount stay hidden until the total is sent', not c('open') ? 'sheets' and not c('open') ? 'total' and not c('open') ? 'disc');
select ck('no invoice, no bank line', not c('open') ? 'inv' and not c('open') ? 'bank');
select ck('unknown code', album_link_client('cccccccccccccccccccccccccccc', '482913')->>'error' = 'closed' and album_link_client('%', '482913')->>'error' = 'closed' and album_link_client('', '482913')->>'error' = 'closed' and album_link_client(null, null)->>'error' = 'closed');
do $$ begin perform * from album_link; raise exception 'FAILED: table open'; exception when insufficient_privilege then raise notice 'ok: a visitor cannot read the table'; end $$;
do $$ begin perform _al_view('x'); raise exception 'FAILED: view open'; exception when insufficient_privilege then raise notice 'ok: a visitor cannot skip the PIN'; end $$;
do $$ begin perform album_link_staff('list'); raise exception 'FAILED: staff open'; exception when insufficient_privilege then raise notice 'ok: a visitor cannot call the studio side'; end $$;
do $$ begin perform _al_gal('jb'); raise exception 'FAILED: gal open'; exception when insufficient_privilege then raise notice 'ok: a visitor cannot ask for a gallery'; end $$;
select ck('a visitor reads no records', (select count(*) = 0 from docs));
reset role; set role authenticated;
do $$ begin perform * from album_link; raise exception 'FAILED: table open'; exception when insufficient_privilege then raise notice 'ok: a signed-in device cannot read the table either'; end $$;
reset role;

select ck('wrong PIN', c('open', '{}', '000000')->>'error' = 'pin' and c('open', '{}', null)->>'error' = 'pin' and c('acc', '{"name":"Xx"}', '000000')->>'error' = 'pin');
select ck('the right one clears the count', c('open')->>'no' = 'Q1'); select ck('really cleared', (select fails = 0 from album_link));
select c('open', '{}', '000000') from generate_series(1,5);
select ck('five wrong PINs lock, also for the right one', c('open')->>'error' = 'wait');
update album_link set locked_until = now() - interval '1 minute'; select ck('open again after the wait', c('open')->>'no' = 'Q1');
select ck('closed by the studio', s('on','{"on":false}')->'list'->0->>'on' = 'false' and c('open')->>'error' = 'closed' and s('on','{"on":true}') is not null and c('open')->>'no' = 'Q1');

select ck('copies before accepting', c('copies','{"n":1}')->>'copies' = '1' and c('copies','{"n":99}')->>'error' = 'number' and c('copies','{"n":1.5}')->>'error' = 'number');
select ck('accept: name needed, old prices refused', c('acc','{"name":" "}')->>'error' = 'name' and c('acc','{"name":"Kala","key":"1/1/1/1"}')->>'error' = 'changed');
select ck('a quotation that has ended', sv('{"valid":"2020-01-01"}') is not null and c('acc','{"name":"Kala","key":"100/500/80/400"}')->>'error' = 'ended' and sv('{"valid":""}') is not null);
select ck('accepted', c('acc','{"name":"Kala","po":"PO-1","key":"100/500/80/400"}')->'acc'->>'name' = 'Kala');
select ck('the owner is told', (select count(*) = 1 and bool_and(data->>'title' like '%Sample Co: accepted the quotation Q1' and data->>'status' = 'open') from docs where coll = 'co/ccf/ownerq'));
select ck('no total to confirm yet', c('ok','{"name":"Kala","total":1650}')->>'error' = 'changed');
select ck('photos: only real links', c('photos','{"link":"javascript:alert(1)"}')->>'error' = 'link' and c('photos','{"link":"http://x.y"}')->>'error' = 'link' and c('photos','{"link":"https://drive.example.com/a","cover":"Own"}')->'photos'->>'cover' = 'Own');
select ck('total sent: 12x100+500 + 12x80+400 - 50', sv('{"tot":{"ts":"x"}}') is not null and (c('open')->>'total')::numeric = 3010 and c('open')->>'sheets' = '12');
select ck('a different total is refused', c('ok','{"name":"Kala","total":3000}')->>'error' = 'changed');
select ck('one copy less changes it', (c('copies','{"n":0}')->>'total')::numeric = 1650 and c('ok','{"name":"Kala","total":3010}')->>'error' = 'changed');
select ck('confirmed', (c('ok','{"name":"Kala","total":1650}')->'ok'->>'total')::numeric = 1650 and c('copies','{"n":3}')->>'error' = 'changed');
select ck('a price change asks again', sv('{"p":{"rate":110,"fee":500,"crate":80,"cfee":400}}') is not null and c('ok','{"name":"Kala","total":1770}')->>'error' = 'changed' and c('acc','{"name":"Kala","key":"110/500/80/400"}')->'acc'->>'key' = '110/500/80/400' and (c('ok','{"name":"Kala","total":1770}')->'ok'->>'total')::numeric = 1770);
select ck('an old copy cannot overwrite a newer one', album_link_staff('save','{"job":"ja","rev":1,"d":{}}')->>'error' = 'stale');

-- album pages
select ck('no pages yet', s('show')->>'error' = 'pages' and not c('open') ? 'pages' and c('note','{"item":1,"t":"x"}')->>'error' = 'changed');
insert into gallery(id, job_id, title) values ('ggggggggggggggggggggggga','ja','Sample'),('gggggggggggggggggggggggb','jb','OTHER-JOB');
insert into gallery_item(gallery_id, kind, name, path, sort) values ('ggggggggggggggggggggggga','album','01','ggggggggggggggggggggggga/album/1.jpg',1),('ggggggggggggggggggggggga','album','02','ggggggggggggggggggggggga/album/2.jpg',2),('ggggggggggggggggggggggga','photo','SECRET-PHOTO','p',1),('gggggggggggggggggggggggb','album','OTHER-PAGE','o',1);
select ck('uploaded but not shown: the client sees none', not c('open') ? 'pages');
select ck('shown: only the album pages of this job', s('show') is not null and jsonb_array_length(c('open')->'pages') = 2 and c('open')::text !~ 'OTHER|SECRET');
select ck('a page of another job cannot be marked', c('note','{"item":4,"t":"x","x":"1","y":"1"}')->>'error' = 'changed' and c('note','{"item":3,"t":"x"}')->>'error' = 'changed'); select ck('nothing written', (select count(*) = 0 from gallery_note));
select ck('no corrections to send yet', c('corr')->>'error' = 'notes');
select ck('a note on a spot', (c('note','{"item":1,"t":"Darker","x":"20.5","y":"30"}')->'notes'->0->>'x')::numeric = 20.5);
select ck('removed again, two new ones', jsonb_array_length(c('nodel','{"id":1}')->'notes') = 0 and c('note','{"item":1,"t":"A"}') is not null and jsonb_array_length(c('note','{"item":2,"t":"B"}')->'notes') = 2);
select ck('with open notes the album cannot be confirmed', c('albok')->>'error' = 'notes');
select ck('corrections sent, pages closed', c('corr')->'corr'->>'ts' is not null and c('note','{"item":1,"t":"C"}')->>'error' = 'changed');
select ck('changing: hidden from the client, round 2', s('change')->'list'->0->'g'->>'round' = '2' and not c('open') ? 'pages' and c('open')->>'round' = '2');
select ck('new pages shown, old notes stay as round 1', s('show') is not null and c('open')->'prev'->>'round' = '2' and c('open')->'notes'->0->>'r' = '1' and c('open')->'corr' = 'null');
select ck('album confirmed', c('albok')->'alb'->>'name' = 'Kala'); select ck('and the job knows', (select data->'steps' ? 'confirmed' from docs where path = 'co/ccf/jobs/ja'));
select ck('the studio takes it back', s('open') is not null); update docs set data = data #- '{steps,confirmed}' where path = 'co/ccf/jobs/ja';
select ck('and the client can mark again', c('open')->'alb' = 'null' and jsonb_array_length(c('note','{"item":1,"t":"D"}')->'notes') = 3); select c('nodel', jsonb_build_object('id', (select max(id) from gallery_note)));
select ck('confirmed again', c('albok')->'alb' <> 'null');
update docs set data = data #- '{steps,confirmed}' where path = 'co/ccf/jobs/ja'; select ck('also when only the job step was undone', c('open')->'alb' = 'null' and c('albok')->'alb' <> 'null');

-- invoice
select ck('paid is refused before there is an invoice', c('pay','{"amt":"100","date":"2026-01-01"}')->>'error' = 'changed');
insert into docs(path, coll, data) values ('co/ccf/money/ja','co/ccf/money','{"invoiceNo":31,"pkgName":"Album pages, 12 sheets","total":1320,"extras":[{"desc":"Design and binding","qty":1,"rate":500,"amt":500}],"disc":50,"pays":[{"amt":1000,"ts":"2026-01-02T06:00:00Z","note":"SECRET-PAY","by":"SECRET-WHO"},{"amt":55,"chk":true,"ts":"2026-01-03"}]}');
select ck('a number in the books alone shows nothing', not c('open') ? 'inv');
select sv('{"inv":{"ts":"2026-01-01T00:00:00Z","po":"PO-1"}}');
select ck('invoice: same lines, same total', (c('open')->'inv'->>'total')::numeric = 1770 and c('open')->'inv'->>'no' = '31' and jsonb_array_length(c('open')->'inv'->'lines') = 3 and c('open')->>'bank' = 'SAMPLE BANK LINE');
select ck('payments: only what is really received, no inner notes', jsonb_array_length(c('open')->'pays') = 1 and c('open')::text !~ 'SECRET');
select ck('I have paid: checks', c('pay','{"amt":"0","date":"2026-01-01"}')->>'error' = 'number' and c('pay','{"amt":"10","date":"2999-01-01"}')->>'error' = 'date' and c('pay','{"amt":"10","date":"x"}')->>'error' = 'date');
select ck('told, and the money record is untouched', c('pay','{"amt":"770","date":"2026-01-05","ref":"R9"}')->'told'->0->>'ref' = 'R9'); select ck('money record untouched', (select jsonb_array_length(data->'pays') = 2 from docs where path = 'co/ccf/money/ja'));
select ck('question', c('ask','{"t":"Another date?"}')->'ask'->0->>'t' = 'Another date?' and c('ask','{"t":""}')->>'error' = 'text');
select ck('too long or unknown', c('ask', jsonb_build_object('t', repeat('x', 7000)))->>'error' = 'long' and c('drop')->>'error' = 'act');
select ck('new PIN: the old one stops', s('pin','{"pin":"909090"}') is not null and c('open')->>'error' = 'pin' and c('open','{}','909090')->>'no' = 'Q1');
do $$ begin for i in 1..60 loop perform album_link_client(a(), '909090', 'photos', '{"link":""}'); end loop; end $$;
select ck('at most 40 lines a day for the owner', (select count(*) <= 40 from docs where coll = 'co/ccf/ownerq'));
select ck('the other job was never touched', (select data = '{"no":902,"title":"OTHER-JOB","client":"OTHER-CLIENT","kind":"out","steps":{}}' from docs where path = 'co/ccf/jobs/jb') and (select count(*) = 0 from gallery_note n join gallery_item i on i.id = n.item_id where i.gallery_id like '%b'));
select ck('and the gallery page of couples still opens as before', gallery_open('gggggggggggggggggggggggb')->'g'->>'title' = 'OTHER-JOB');
