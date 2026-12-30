-- Films on the one link (setup-one-link-films.sql), after one-link.sql's made-up couples. Run: tests/one-link/run.sh does it too. gallery_open: the real one of setup-gallery.sql, or OPEN= another script's.
\set ON_ERROR_STOP 1
\i tests/prelude.sql
alter table gallery add column client text, add column state jsonb default '{}', add column album jsonb; alter table gallery_item add column name text, add column url text, add column w int, add column h int, add column ours boolean default false;
create table gallery_pick(gallery_id text,item_id bigint); create table gallery_note(id int,gallery_id text,item_id bigint,t numeric,x numeric,y numeric,body text,author text,round int,done boolean,ts timestamptz);
create function album_brand(text) returns jsonb language sql as 'select null::jsonb';
\i tests/open.sql
grant execute on function gallery_open(text) to anon;
create function ck(n text,b boolean) returns void language plpgsql as $$begin if b is not true then raise exception 'FAILED: %',n; end if; raise notice 'ok: %',n; end$$;
create table k(n text primary key, t text); grant all on k to public; create function kv(x text) returns text language sql as $$select t from k where n=x$$;
insert into gallery_item(id,gallery_id,kind,section,sort,name,url,path,thumb) values (11,'gal1','video','Wedding',1,'Highlight','https://youtu.be/HIGHLIGHT01',null,null),(12,'gal1','video','Wedding',2,'Full film','https://youtu.be/SECRETFULL1',null,'gx/th.jpg');
update docs set data=jsonb_set(data,'{steps,vdelivered}','{"link":"https://youtu.be/SECRETFULL1"}') where path='co/ccf/jobs/old';
select ck('no private film: gallery_open answers as before', gallery_open('gal1')->'items'->1 ? 'url' or gallery_open('gal1')::text like '%SECRETFULL1%');
insert into k select 'before', gallery_open('gal1')::text;
\i sql/setup-one-link-films.sql
\i sql/setup-one-link-films.sql
select ck('nothing private: exactly the same answer after the script', gallery_open('gal1')=kv('before')::jsonb and couple_highlight('codeOLDOLDOLD1')='[]');
update gallery set data=data||'{"films":{"11":{"done":true},"12":{"lock":true,"done":true,"hd":"https://youtu.be/SECRETFULL1","dl":"https://drive.google.com/SECRETDL","xml":{"ref":"x"}}}}' where id='gal1';
insert into k select 'viw', couple_share_make('codeOLDOLDOLD1','246810','view','Grandma','','A')->>'key'; insert into k select 'adm', couple_share_make('codeOLDOLDOLD1','246810','admin','Partner','','A')->>'key';
set role anon;
select ck('private film: name shows, no address anywhere', r::text !~ 'SECRET|gx/th' and exists(select 1 from jsonb_array_elements(r->'items') x where x->>'name'='Full film' and x->>'lock'='true')) from gallery_open('gal1') r;
select ck('the Highlight keeps its address', gallery_open('gal1')::text like '%HIGHLIGHT01%');
select ck('no PIN, no film', gallery_films('gal1')->>'error'='needpin' and gallery_films('gal1','','x')->>'error'='needpin');
select ck('wrong PIN refused', gallery_films('gal1','000000')->>'error'='wrongpin');
select ck('the one PIN opens it', f->'films'->'12'->>'url' like '%SECRETFULL1' and f->'films'->'12'->>'dl' like '%SECRETDL' and not f->'films' ? '11') from gallery_films('gal1','246810') f;
select ck('a Can edit link opens it, View only does not', gallery_films('gal1','',kv('adm')) ? 'films' and gallery_films('gal1','',kv('viw'))->>'error'='needpin');
select ck('View only: no film address on the couple''s page', couple_as(kv('viw'),'couple_open','{}')::text !~ 'SECRET' and couple_as(kv('adm'),'couple_open','{}')::text ~ 'SECRETFULL1');
select ck('Highlight beside the PIN, nothing else', couple_highlight('codeOLDOLDOLD1')='[{"name":"Highlight","url":"https://youtu.be/HIGHLIGHT01"}]' and couple_highlight('nothing')='[]');
select ck('unknown gallery', gallery_open('nothing') is null and gallery_films('nothing','246810')->>'error'='closed');
reset role; update couple_links set fails=0,locked_until=null; set role anon; select gallery_films('gal1','000000') from generate_series(1,5) \g /dev/null
select ck('5 wrong tries lock, as on their page', gallery_films('gal1','246810')->>'error'='locked');
do $$begin perform _gallery_open_all('gal1'); raise exception 'FAILED: inner function open'; exception when insufficient_privilege then raise notice 'ok: LAST'; end$$;
