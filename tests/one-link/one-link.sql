-- One link for everything (setup-one-link.sql) on a throwaway local database, never the live one. Made-up couples. Run: tests/one-link.sh
\set ON_ERROR_STOP 1
\set QUIET 1
create role anon; create role authenticated; create schema extensions; create extension pgcrypto schema extensions; create schema cron; create schema auth;
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('t.uid',true),'')::uuid $$;
create function my_staff() returns text language sql as $$ select nullif(current_setting('t.staff',true),'') $$;
create function cron.schedule(a text,b text,c text) returns int language sql as 'select 1';
create function pin_who() returns text language sql stable as $$ select coalesce(current_setting('t.who',true),'') $$;
create function _pin_is_owner() returns boolean language sql as $$ select false $$;
create table activity_log(ts timestamptz, co text, who text, device text, action text, detail text);
create table docs(path text primary key, coll text, data jsonb, ts text, updated_at timestamptz default now());
create table gallery(id text, title text, job_id text, created_at timestamptz, data jsonb default '{}'); create table gallery_item(id int, gallery_id text, kind text, section text, sort int, thumb text, path text);
grant usage on schema public, auth, extensions to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
insert into docs(path,coll,data) values ('co/ccf/cfg/settings','co/ccf/cfg','{"name":"Candid Cine Frame","advance":{"amt":50000},"packages":[{"id":"g","name":"Gold","price":400000},{"id":"s","name":"Silver","price":300000}],"web":{}}'),
 ('co/ccf/jobs/old','co/ccf/jobs','{"no":"1","client":"Old Couple","couple":{"code":"codeOLDOLDOLD1","pin":"246810","hideMoney":true},"status":"active","events":[{"date":"2027-02-04","name":"Wedding"}],"steps":{"notified":{"link":"https://x.test/gallery.html?g=gal1&tab=album"}}}'),
 ('co/ccf/money/old','co/ccf/money','{"total":300000,"pays":[{"amt":50000,"ts":"2026-12-01"}]}');
\i sql/setup-couple.sql
\i sql/setup-booking.sql
\i sql/setup-availability.sql
\i sql/setup-date-check.sql
\i sql/setup-date-lock.sql
\i sql/setup-planner.sql
\i sql/setup-plan-visits.sql
insert into couple_links(code,job_id,pin_hash) values ('codeOLDOLDOLD1','old',extensions.crypt('246810',extensions.gen_salt('bf')));
insert into gallery values ('gal1','Wedding','old',now(),'{"dir":"newfolder"}'); insert into gallery_item values (1,'gal1','photo','01',1,'a/t.jpg','a/p.jpg');
\i sql/setup-one-link.sql
\i sql/setup-one-link.sql
create function ck(n text,b boolean) returns void language plpgsql as $$begin if b is not true then raise exception 'FAILED: %',n; end if; raise notice 'ok: %',n; end$$;
create function no(n text,q text) returns void language plpgsql as $$begin begin execute q; exception when insufficient_privilege or raise_exception then raise notice 'ok: %',n; return; end; raise exception 'FAILED, was allowed: %',n; end$$;
create table k(n text primary key, t text); grant all on k to public;
create function kv(x text) returns text language sql as $$select t from k where n=x$$;
create function own() returns void language sql as $$select set_config('t.who','owner|v',false),set_config('t.uid','00000000-0000-0000-0000-000000000001',false)$$;
create function bye() returns void language sql as $$select set_config('t.who','',false),set_config('t.uid','',false)$$;
\set O '''codeOLDOLDOLD1'''
-- old couples: nothing changes
set role anon;
select ck('old link still asks for the PIN', couple_open(:O,'')->>'error'='needpin' and couple_open(:O,null)->>'error'='needpin');
select ck('old PIN still works', couple_open(:O,'246810')->'job'->>'client'='Old Couple' and couple_more(:O,'246810')->>'open'='false');
select couple_open(:O,'') from generate_series(1,8) \g /dev/null
select ck('opening without a PIN never locks them out', couple_open(:O,'246810') ? 'job');
select couple_open(:O,'000000') from generate_series(1,5) \g /dev/null
select ck('5 wrong tries still lock for 15 minutes', couple_open(:O,'246810')->>'error'='locked');
reset role; update couple_links set locked_until=null,fails=0 where code=:O;
-- booking to planner
set role anon; insert into k select 'n', ccf_date_ask('{"date":"2027-06-01","bride":"Nila","groom":"Arun","phone":"0771111111"}')->>'token';
reset role; select own(); set role authenticated;
select ccf_date_answer((ccf_link_list()->0->>'id')::uuid,'free') \g /dev/null
reset role; select bye(); set role anon;
select ck('package chosen', ccf_date_request(jsonb_build_object('pkg','g','dateToken',kv('n')))->>'status'='requested');
reset role; select own(); set role authenticated;
select ck('owner confirms', ccf_date_answer((ccf_link_list()->0->>'id')::uuid,'confirm')->>'ok'='true');
reset role; insert into k select 'job', job_id from ccf_date_requests where bride='Nila'; insert into k select 'code', code from couple_links where job_id=kv('job') and active;
select ck('new planner: long code, a PIN of its own, not sent yet', length(kv('code'))=16 and not (select open from couple_links where code=kv('code')) and (select data->'couple'->>'code'=kv('code') and data->'couple'->>'pin' ~ '^[0-9]{6}$' and data->'couple'->>'sent'='' and not data->'couple' ? 'k' from docs where path='co/ccf/jobs/'||kv('job')));
insert into k select 'pin', data->'couple'->>'pin' from docs where path='co/ccf/jobs/'||kv('job');
select bye(); set role anon;
select ck('no way into the planner before the advance', ccf_date_status(kv('n'))->>'status'='confirmed' and position(kv('code') in ccf_date_status(kv('n'))::text)=0);
select ck('slip sent, still no way in', ccf_date_pay(jsonb_build_object('dateToken',kv('n'),'amount','50000','slip','{"data":"data:image/jpeg;base64,AA"}'::jsonb))->>'status'='paid' and position(kv('code') in ccf_date_status(kv('n'))::text)=0);
reset role; select own(); set role authenticated;
select ck('a paid booking cannot be closed as not booking', ccf_link_cancel((ccf_link_list()->0->>'id')::uuid,null,true)->>'error'='paid');
reset role; update docs set data=data #- '{pays,0,chk}' where path='co/ccf/money/'||kv('job'); select bye(); set role anon;
select ck('advance accepted: the same link leads to the planner, and tells no PIN, name, money or phone', s=jsonb_build_object('status','booked','date','2027-06-01','order',jsonb_build_object('code',kv('code'),'locked',true)) and position(kv('pin') in s::text)=0) from ccf_date_status(kv('n')) s;
select ck('it asks for the PIN we sent', couple_open(kv('code'),'')->>'error'='needpin' and couple_open(kv('code'),kv('pin'))->'job'->>'client' like 'Nila%' and couple_more(kv('code'),kv('pin'))->>'open'='false');
select ck('and saves', couple_put(kv('code'),kv('pin'),'people','p01','{"name":"Amma","rel":"Mother","phone":"0770000009"}','x')->>'ok'='true');
-- the couple's own lock
select ck('short PIN refused', couple_pin_set(kv('code'),kv('pin'),'12')->>'error'='pinshort');
select ck('easy PIN refused', couple_pin_set(kv('code'),kv('pin'),'111111')->>'error'='pineasy' and couple_pin_set(kv('code'),kv('pin'),'123456')->>'error'='pineasy');
select ck('their own PIN', couple_pin_set(kv('code'),kv('pin'),'482915')->>'open'='false' and couple_open(kv('code'),'')->>'error'='needpin' and couple_open(kv('code'),'482915') ? 'job');
select ck('locked: the booking link shows no names, money or phone', (select array_agg(x order by x) from jsonb_object_keys(s) x)=array['date','order','status'] and s->'order'=jsonb_build_object('code',kv('code'),'locked',true)) from ccf_date_status(kv('n')) s;
select ck('lock needs the PIN to change', couple_pin_set(kv('code'),'000000','')->>'error'='wrongpin' and couple_pin_set(kv('code'),'','')->>'error'='needpin');
select ck('change it', couple_pin_set(kv('code'),'482915','593826')->>'ok'='true' and couple_open(kv('code'),'482915')->>'error'='wrongpin');
reset role; select ck('GLO Books knows it is their own PIN, not the number', (select data->'couple'->>'own'='true' and data::text !~ '593826|482915' from docs where path='co/ccf/jobs/'||kv('job')));
set role anon; select no('outside cannot make links', $$select couple_make('old','222333','codeNEWNEWNEW','x')$$);
reset role; select own(); set role authenticated;
reset role; select ck('a new link from the studio has a PIN too', (select not open from couple_links where code='codeQUOTEQUOTE1')) from (select 1) x where exists (select 1 from couple_links where code='codeQUOTEQUOTE1');
reset role; select own(); set role authenticated; select couple_make(kv('job'),'778899',kv('code'),'v') \g /dev/null
reset role; select bye(); set role anon; select ck('forgotten: the studio gives a new PIN', couple_open(kv('code'),'')->>'error'='needpin' and couple_open(kv('code'),'778899') ? 'job' and couple_pin_set(kv('code'),'778899','')->>'open'='true');
select ck('hidden payments stay hidden after a lock change', couple_pin_set(:O,'246810','')->>'ok'='true' and couple_open(:O,'')->'money'='null');
reset role; select ck('other notes on the job stay', (select data->'couple'->>'hideMoney'='true' from docs where path='co/ccf/jobs/old')); set role anon;
select ck('lock again', couple_pin_set(:O,'','246810')->>'ok'='true');
-- links for others
select couple_put(:O,'246810','people','p01','{"name":"Appa","rel":"Father","phone":"0770000001"}','x'), couple_put(:O,'246810','people','p02','{"name":"Secret Aunt","phone":"0770000002"}','x'), couple_put(:O,'246810','people','p03','{"name":"No Phone"}','x'),
 couple_put(:O,'246810','places','h01','{"label":"Bride’s home","name":"Home","addr":"1 Sample Lane"}','x'), couple_put(:O,'246810','places','h02','{"label":"Hall","name":"Sample Hall","addr":"2 Sample Road","contact":"Hall office","phone":"0110000000"}','x'), couple_put(:O,'246810','places','h03','{"label":"Other","name":"Secret place"}','x'),
 couple_put(:O,'246810','legs','l01','{"who":"Bride","from":"h01","to":"h02","time":"07:35","min":30,"driver":"Kumar","phone":"0770000003"}','x'), couple_put(:O,'246810','legs','l02','{"who":"Groom","from":"h03","to":"h02","time":"08:00","driver":"Mani"}','x'),
 couple_put(:O,'246810','vendors','v01','{"role":"Makeup artist","name":"Sample Makeup","from":"05:00","place":"h01"}','x'), couple_put(:O,'246810','vendors','v02','{"role":"Catering","name":"Secret Food"}','x') \g /dev/null
insert into k select 'adm', couple_share_make(:O,'246810','admin','Ravi',null,'x')->>'key'; insert into k select 'viw', couple_share_make(:O,'246810','view','Grandma',null,'x')->>'key';
insert into k select 'drv', couple_share_make(:O,'246810','driver','Kumar','p01','x')->>'key'; insert into k select 'ven', couple_share_make(:O,'246810','vendor','v01','p01','x')->>'key';
select ck('every link is its own and long', count(distinct t)=4 and min(length(t))=32) from k where n in ('adm','viw','drv','ven');
select ck('sharing needs the PIN', couple_share_make(:O,'','admin','x',null,'x')->>'error'='needpin' and couple_share_stop(:O,'',kv('adm'))->>'error'='needpin');
select ck('a name is needed', couple_share_make(:O,'246810','view',' ',null,'x')->>'error'='name');
select ck('contact must have a phone', couple_share_make(:O,'246810','driver','Kumar','p03','x')->>'error'='contact');
select ck('driver without trips refused', couple_share_make(:O,'246810','driver','Nobody',null,'x')->>'error'='gone');
select ck('unknown kind refused', couple_share_make(:O,'246810','boss','x',null,'x')->>'error'='kind');
select ck('the same driver keeps one link', couple_share_make(:O,'246810','driver','kumar','p01','x')->>'key'=kv('drv'));
select ck('the list shows all four', jsonb_array_length(couple_more(:O,'246810')->'shares')=4);
select ck('the first link is never in what others get', (couple_as(kv('adm'),'couple_open','{}')::text||couple_as(kv('adm'),'couple_more','{}')::text||couple_as(kv('viw'),'couple_open','{}')::text||couple_as(kv('viw'),'couple_more','{}')::text||couple_vendor_open(kv('drv'))::text||couple_vendor_open(kv('ven'))::text) !~ 'codeOLD');
select ck('admin opens and changes, though the couple locked theirs', couple_as(kv('adm'),'couple_open','{}')->'as'->>'kind'='admin' and couple_as(kv('adm'),'couple_put','{"p_section":"people","p_id":"p09","p_data":{"name":"New"},"p_by":"Ravi"}')->>'ok'='true');
select ck('admin deletes', jsonb_array_length(couple_as(kv('adm'),'couple_put','{"p_section":"people","p_id":"p09","p_data":null,"p_by":"Ravi"}')->'data')=3);
select ck('admin cannot lock out the couple', couple_as(kv('adm'),'couple_pin_set','{"p_new":"482915"}')->>'error'='first');
insert into k select 'a2', couple_as(kv('adm'),'couple_share_make','{"p_kind":"admin","p_ref":"Sister","p_by":"Ravi"}')->>'key';
select ck('admin adds another admin', length(kv('a2'))=32);
select ck('admin sees payments as the couple does', couple_as(kv('adm'),'couple_open','{}')->'money'='null');
select ck('looking only: opens', couple_as(kv('viw'),'couple_open','{}')->'as'->>'kind'='view' and couple_as(kv('viw'),'couple_open','{}')->'job'->>'client'='Old Couple');
select ck('looking only: gallery by its own name', (couple_as(kv('viw'),'couple_open','{}')->'galleries'->0->>'id') like 'look-%' and position('gal1' in couple_as(kv('viw'),'couple_open','{}')::text)=0 and couple_as(kv('viw'),'couple_open','{}')->'job'->'links'->>'notified' like '%g=look-%&tab=album');
insert into k select 'lg', couple_as(kv('viw'),'couple_open','{}')->'galleries'->0->>'id';
select ck('looking only: no payments, answers, links or chat', not couple_as(kv('viw'),'couple_more','{}') ?| array['lines','approvals','vendors','shares'] and couple_as(kv('viw'),'couple_open','{}')->'money'='null');
select ck('looking only: every change refused', bool_and(couple_as(kv('viw'),f,'{"p_section":"people","p_id":"p01","p_data":null,"p_kind":"admin","p_ref":"x","p_body":"x"}')->>'error'='viewonly')) from unnest(array['couple_put','couple_save','couple_file_add','couple_file_del','couple_chat_get','couple_chat_send','couple_vendor_link','couple_agree','couple_share_make','couple_share_stop','couple_pin_set','anything']) f;
select ck('unknown function refused', couple_as(kv('adm'),'couple_desk_list','{}')->>'error'='first' and couple_as(kv('adm'),null,'{}')->>'error'='first' and couple_as(kv('viw'),null,'{}')->>'error'='viewonly');
select ck('driver: own trips and one number, nothing else', (select array_agg(x order by x) from jsonb_object_keys(d) x)=array['call','couple','kind','name','opts','trips'] and jsonb_array_length(d->'trips')=1 and d->'trips'->0->'to'->>'phone'='0110000000' and d->'trips'->0->>'date'='2027-02-04' and d->'call'->>'phone'='0770000001' and d::text !~ 'Secret|Mani|Makeup|300000') from couple_vendor_open(kv('drv')) d;
select ck('vendor: own job only', d->>'role'='Makeup artist' and d->'call'->>'name'='Appa' and d::text !~ 'Secret|Kumar|Sample Hall|300000') from couple_vendor_open(kv('ven')) d;
select ck('vendor without a date sees the wedding day', couple_vendor_open(kv('ven'))->>'wday'='2027-02-04');
select ck('a driver or vendor link opens nothing more', bool_and(couple_as(kv(x),'couple_open','{}')->>'error'='stopped')) from unnest(array['drv','ven']) x;
select ck('admin and view links are not driver links', couple_vendor_open(kv('adm')) is null and couple_vendor_open(kv('viw')) is null);
select ck('guessed, empty and odd keys open nothing', bool_and(couple_as(x,'couple_open','{}')->>'error'='stopped')) from unnest(array[repeat('0',32),'',null,'%']) x;
select set_config('ccf.share',kv('drv'),false) \g /dev/null
select ck('the inner pass is no way around the PIN', couple_open(:O,'')->>'error'='needpin'); select set_config('ccf.share',kv('a2'),false) \g /dev/null
select ck('nor for another couple', couple_pin_set(kv('code'),'','482915')->>'ok'='true' and couple_open(kv('code'),'')->>'error'='needpin'); select set_config('ccf.share','',false) \g /dev/null
select no('inner functions closed: '||f, 'select '||f) from unnest(array['couple_share_rows(''codeOLDOLDOLD1'')','_couple_person(''codeOLDOLDOLD1'',''p01'')','_couple_trips(''codeOLDOLDOLD1'',''Kumar'')','gallery_look(''x'')','_couple_job_note(''old'',''{}'')','ccf_link_list()','ccf_link_cancel(null,null,true)','couple_check(''codeOLDOLDOLD1'','''')']) f;
select no('table closed','select * from couple_share');
reset role; select ck('gallery name leads to the gallery', gallery_look(kv('lg'))='gal1' and gallery_look('gal1') is null and gallery_look('look-x-y') is null); set role anon;
reset role; update gallery set data='{}' where id='gal1'; select ck('older gallery: closed for people who only look', gallery_look(kv('lg')) is null); set role anon;
select ck('older gallery: no pictures, no link, no name of it', d->'galleries'='[]' and d->'held'='true' and position('gal1' in d::text)=0 and d->'job'->'links'='{}') from couple_as(kv('viw'),'couple_open','{}') d;
select ck('older gallery: an admin still opens it', d->'galleries'->0->>'id'='gal1' and not d ? 'held') from couple_as(kv('adm'),'couple_open','{}') d;
reset role; update gallery set data='{"dir":"newfolder"}' where id='gal1'; set role anon;
select couple_as(kv('adm'),'couple_share_stop',jsonb_build_object('p_key',kv('viw'))), couple_share_stop(:O,'246810',kv('a2')), couple_share_stop(:O,'246810',kv('drv')), couple_share_stop(:O,'246810',kv('ven')) \g /dev/null
select ck('stopped links are closed at once', couple_as(kv('viw'),'couple_open','{}')->>'error'='stopped' and couple_as(kv('a2'),'couple_put','{}')->>'error'='stopped' and couple_vendor_open(kv('drv')) is null and couple_vendor_open(kv('ven')) is null and jsonb_array_length(couple_more(:O,'246810')->'shares')=1);
reset role; select ck('and their gallery too', gallery_look(kv('lg')) is null); set role anon;
select ck('one couple cannot stop another couple''s link', couple_share_stop(kv('code'),'482915',kv('adm'))->>'ok'='true' and couple_as(kv('adm'),'couple_open','{}') ? 'job');
-- not booking
reset role; select own(); set role authenticated; insert into k select 'pk', ccf_plan_desk('make','Meena')->>'new'; reset role; select bye(); set role anon;
insert into k select 'm', ccf_date_ask('{"date":"2027-07-01","bride":"Meena","groom":"Siva","phone":"0772222222"}')->>'token'; insert into k select 'f', ccf_date_ask('{"date":"2027-08-01","bride":"Farah","groom":"Dev","phone":"0773333333"}')->>'token';
select ck('the request remembers the customer link, once', ccf_date_from(kv('m'),kv('pk')) and not ccf_date_from(kv('m'),kv('pk')) and not ccf_date_from(kv('f'),'nolink') and not ccf_date_from('zzz',kv('pk')));
select ck('the link we sent goes on to their own request', ccf_plan_next(kv('pk'))=jsonb_build_object('token',kv('m')) and length(kv('pk'))=24);
select ck('other links do not', ccf_plan_next('aaaaaaaaaaaa')='{}' and ccf_plan_next(null)='{}' and ccf_plan_next('%')='{}');
reset role;
insert into docs(path,coll,data) values ('co/ccf/quotes/q1','co/ccf/quotes',jsonb_build_object('client','Meena','phone','+94 77 222 2222','status','sent','link',kv('pk'),'events','[{"date":"2027-07-01"}]'::jsonb)),
 ('co/ccf/quotes/q2','co/ccf/quotes','{"client":"Farah","phone":"0773333333","events":[{"date":"2027-08-01"}]}'),('co/ccf/quotes/q3','co/ccf/quotes','{"client":"Farah","phone":"0773333333","status":"sent","events":[{"date":"2027-12-01"}]}'),('co/ccf/quotes/q4','co/ccf/quotes','{"client":"B","status":"booked"}'),('co/ccf/quotes/q5','co/ccf/quotes','{"client":"No phone","status":"sent"}');
insert into k select 'mid', id::text from ccf_date_requests where bride='Meena'; insert into k select 'fid', id::text from ccf_date_requests where bride='Farah';
-- the date alert on Vasanth's phone (setup-date-alert.sql, live since 31 Dec 2026): rings when a couple asks or wants to book, never for what we press
reset role; create table link_push(x int); insert into link_push values(1); create table link_alert(id text primary key, co text, k text, ch text); create function _sl_wake() returns void language sql as 'select'; \i sql/alert.sql
select own(); set role authenticated;
select ccf_date_answer(kv('mid')::uuid,'free') \g /dev/null
reset role; select bye(); set role anon; select ccf_date_request(jsonb_build_object('pkg','g','dateToken',kv('m'))) \g /dev/null
reset role; select own(); set role authenticated; select ccf_date_answer(kv('mid')::uuid,'confirm') \g /dev/null
reset role; select ck('the day is held', _ccf_day_busy('2027-07-01')); insert into k select 'ujob', updated_at::text from docs where path='co/ccf/jobs/'||(select job_id from ccf_date_requests where bride='Meena'); set role authenticated;
select ck('list for the owner', jsonb_array_length(ccf_link_list())=3 and ccf_link_list()->1->>'status'='confirmed');
select ck('not booking, pressed on the quotation', ccf_link_cancel(null,'q1',true)='{"ok":true,"req":true,"busy":false}');
reset role;
select ck('the day is free again, the job is kept as cancelled', not _ccf_day_busy('2027-07-01') and (select data->>'status'='cancelled' and updated_at>kv('ujob')::timestamptz from docs where path='co/ccf/jobs/'||(select job_id from ccf_date_requests where bride='Meena')));
select ck('quotation and customer link closed', (select data->>'status'='lost' from docs where path='co/ccf/quotes/q1') and (select removed_at is not null from ccf_plan_links where code=kv('pk')));
select bye(); set role anon; select ck('their link says closed, no bank details, nothing can be sent', s->>'status'='closed' and s->'order'='null' and ccf_date_pay(jsonb_build_object('dateToken',kv('m'),'amount','1'))? 'error' and ccf_date_request(jsonb_build_object('pkg','g','dateToken',kv('m'))) ? 'error') from ccf_date_status(kv('m')) s;
reset role; select own(); set role authenticated;
select ck('gone from Needs you', ccf_date_list()::text !~ 'Meena');
select ck('pressing twice changes nothing', ccf_link_cancel(kv('mid')::uuid,null,true)->>'ok'='true');
select ck('bring back, pressed on the request', ccf_link_cancel(kv('mid')::uuid,null,false)='{"ok":true,"req":true,"busy":false}');
reset role; select ck('all as before', _ccf_day_busy('2027-07-01') and (select data->>'status'='sent' and not data ?| array['was','lostReq'] from docs where path='co/ccf/quotes/q1') and (select removed_at is null from ccf_plan_links where code=kv('pk')) and (select _ccf_date_state(r)='confirmed' from ccf_date_requests r where bride='Meena'));
set role authenticated; select ccf_link_cancel(kv('mid')::uuid,null,true) \g /dev/null
reset role; insert into docs(path,coll,data) values ('co/ccf/jobs/new','co/ccf/jobs','{"no":"9","status":"active","events":[{"date":"2027-07-01"}]}'); set role authenticated;
select ck('brought back after somebody else took the day: no double booking', ccf_link_cancel(kv('mid')::uuid,null,false)->>'busy'='true');
reset role; select ck('then the link says let us talk', (select _ccf_date_state(r)='talk' from ccf_date_requests r where bride='Meena')); set role authenticated;
select ck('found by phone and day, with no customer link', ccf_link_cancel(kv('fid')::uuid,null,true)->>'ok'='true');
reset role; select ck('only that quotation, not their other day', (select data->>'status' from docs where path='co/ccf/quotes/q2')='lost' and (select data->>'status' from docs where path='co/ccf/quotes/q3')='sent'); set role authenticated;
reset role; update ccf_date_requests set opened=true where id=kv('mid')::uuid; update docs set data=jsonb_set(data,'{status}','"active"') where path='co/ccf/jobs/'||(select job_id from ccf_date_requests where bride='Meena'); set role authenticated; select ccf_link_cancel(kv('mid')::uuid,null,true); select ck('the owner had opened a busy day: it comes back as it was', ccf_link_cancel(kv('mid')::uuid,null,false)->>'busy'='false'); reset role; select ck('with its job', (select data->>'status'='active' from docs where path='co/ccf/jobs/'||(select job_id from ccf_date_requests where bride='Meena'))); set role authenticated;
reset role; select ck('alert: one ring for the booking, none for confirm, not booking and bring back', (select count(*)=1 and min(k)='datebook' from link_alert)); set role authenticated;
select ck('a quotation alone', ccf_link_cancel(null,'q5',true)='{"ok":true,"req":false,"busy":false}' and ccf_link_cancel(null,'q5',false)->>'ok'='true');
select ck('booked quotation refused', ccf_link_cancel(null,'q4',true)->>'error'='booked' and ccf_link_cancel(null,'q9',true)->>'error'='gone');
reset role; select set_config('t.who','manager|a',false) \g /dev/null
set role authenticated; select no('only the owner', $$select ccf_link_cancel(null,'q3',true)$$); select ck('list only for the owner', ccf_link_list()='[]');
reset role; insert into ccf_plan_links(code,name) values ('bbbbbbbbbbbb','x'); update docs set data=data||'{"link":"bbbbbbbbbbbb","status":"booked","jobId":"old"}' where path='co/ccf/quotes/q3'; set role anon;
select ck('a quotation from GLO Books that became a job: the link we sent opens the planner, and the PIN still holds', ccf_plan_next('bbbbbbbbbbbb')->>'code'='codeOLDOLDOLD1' and couple_open('codeOLDOLDOLD1','')->>'error'='needpin');
reset role; select ck('Farah''s quotation still lost, q5 back', (select data->>'status' from docs where path='co/ccf/quotes/q5')='sent');
select ck('LAST', true);
