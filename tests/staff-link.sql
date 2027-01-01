-- Throwaway-database test for setup-staff-link.sql (made-up people and PINs). Run: tests/staff-link.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role; create role digi_reader;
create schema auth; create schema extensions; create schema storage; create extension pgcrypto schema extensions;
create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('t.jwt', true),'')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
grant usage on schema auth, public, extensions, storage to anon, authenticated;
create table docs(path text primary key, coll text not null, data jsonb not null, ts text, updated_at timestamptz default now(), base_ver timestamptz);
grant select, insert, update, delete on docs to authenticated; grant select on docs to digi_reader;
create table storage.objects(bucket_id text, name text);
create table activity_log(id bigserial, ts timestamptz default now(), co text, who text, device text, action text, detail text);
create table restricted_users(email text, company text, staff_id text);
create function my_staff() returns text language sql stable security definer as $$ select staff_id from public.restricted_users where email = lower(auth.jwt()->>'email') limit 1 $$;
create function can_read(p text) returns boolean language sql stable as $$ select true $$;
create function can_write(p text) returns boolean language sql stable as $$ select true $$;
create function _counter_ok(k text) returns boolean language sql as $$ select false $$;
insert into restricted_users values ('crew@x','ccf','c1');
insert into docs(path, coll, data) values
 ('co/gd/cfg/staff','co/gd/cfg','{"list":[{"id":"owner","name":"Boss","role":"owner","pin":"1111"},{"id":"a","name":"Anu","role":"counter","pin":"3333","phone":"077"},{"id":"b","name":"Bala","role":"studio","pin":"4444"},{"id":"m","name":"Mala","role":"accountant","pin":"6666"},{"id":"z","name":"Left","active":false,"pin":"9999"}]}'),
 ('co/ccf/cfg/team','co/ccf/cfg','{"list":[{"id":"c1","name":"Crew One","role":"staff","pin":"5555"},{"id":"f","name":"Helper","role":"freelancer"}]}');
\i setup-pin.sql
\i setup-read-limits.sql
\i setup-roster.sql
\i setup-staff-apps.sql
\i setup-money-log.sql
\i setup-staff-link.sql
\i setup-staff-link.sql
create schema net; create table net.asked(n bigserial, url text, headers jsonb); create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ insert into net.asked(url, headers) values ($1, $4) returning n $$;
\i setup-staff-alerts.sql
\i setup-staff-alerts.sql
alter table docs enable row level security;
update staff_pins set must_change = false where sid <> 'b';
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function fails(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
create function dd(n int) returns text language sql stable as $$ select to_char((now() at time zone 'Asia/Colombo') + n * interval '1 day', 'YYYY-MM-DD') $$;
create function du(n int) returns text language sql stable as $$ select to_char((dd(n) || ' 16:00+05:30')::timestamptz at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') $$;
create table tk(who text primary key, tok text); grant select on tk to anon; insert into tk values ('none', 'xx');
create function sl(w text, act text, a jsonb default '{}') returns jsonb language sql as $$ select staff_link((select tok from tk where who = w), act, a) $$;
create function dt(p text) returns jsonb language sql security definer as $$ select data from public.docs where path = p $$;
create function mkcode(c text, s text) returns void language sql security definer as $$ insert into link_codes values (_sl_hash('code|12345678'), c, s, now() + interval '1 hour') $$;
create function phone(w text, c text, s text) returns void language plpgsql security definer as $$ declare r jsonb; begin perform mkcode(c, s); r := staff_link(null, 'join', '{"code":"1234 5678"}'); insert into tk values (w, r->>'token'); end $$;
update docs set data = '{"list":[{"id":"owner","name":"Boss","role":"owner","pin":"x"},{"id":"a","name":"Anu","role":"counter","pin":"x","phone":"077"},{"id":"b","name":"Bala","role":"studio","pin":"x"},{"id":"m","name":"Mala","role":"accountant","pin":"x"},{"id":"z","name":"Left","active":false,"pin":"x"}]}' where path = 'co/gd/cfg/staff';
update docs set data = '{"list":[{"id":"vasanth","name":"Boss","role":"owner","pin":"8888"},{"id":"c1","name":"Crew One","role":"staff","pin":"x"},{"id":"c2","name":"Crew Two","role":"staff"},{"id":"f","name":"Helper","role":"freelancer"}]}' where path = 'co/ccf/cfg/team';
insert into docs(path, coll, data) values
 ('co/gd/orders/o1','co/gd/orders', jsonb_build_object('no','GD-1','name','Mrs. One','phone','0771111111','total',5000,'due',du(1),'status','progress','assignee','a','lines','[{"name":"Frame","qty":2,"price":2500}]'::jsonb,'log','[]'::jsonb)),
 ('co/gd/orders/o2','co/gd/orders', jsonb_build_object('no','GD-2','name','Mr. Two','due',du(0),'status','new','assignee','b','lines','[{"name":"Album"}]'::jsonb)),
 ('co/gd/orders/o3','co/gd/orders', jsonb_build_object('no','GD-3','name','Done','due',du(0),'status','delivered','assignee','a','lines','[]'::jsonb)),
 ('co/ccf/jobs/j1','co/ccf/jobs', jsonb_build_object('client','M & A','phone','0772222222','status','active','events',jsonb_build_array(jsonb_build_object('id','e','date',dd(2),'name','Wedding','venue','Hall','time','06:30','crew','[{"who":"c1"}]'::jsonb)))),
 ('co/ccf/shoot/orders/s1','co/ccf/shoot/orders','{"clientNames":"M & A"}'), ('co/ccf/shoot/who/x','co/ccf/shoot/who','{"me":"c1"}'),
 ('co/ccf/chat/old1','co/ccf/chat','{"ch":"all~ccf","from":"c1","text":"ccf only","ts":"2026-01-01T00:00:00.000Z"}'), ('co/ccf/chat/old2','co/ccf/chat','{"ch":"dm~a~b","from":"b","text":"between a and b","ts":"2026-01-01T00:00:01.000Z"}'), ('co/ccf/chat/old3','co/ccf/chat','{"ch":"dm~a~vasanth","from":"vasanth","text":"to a","ts":"2026-01-01T00:00:02.000Z"}'), ('co/ccf/chat/old4','co/ccf/chat','{"ch":"job~j1","from":"c1","text":"job","ts":"2026-01-01T00:00:03.000Z"}');
select phone('a','gd','a'), phone('b','gd','b'), phone('own','gd','owner'), phone('c1','ccf','c1');

create function cln() returns table(i int, job text, sid text, done text) language sql security definer as $$ select * from public._sl_clean((select dd(0))) $$;
create function moods() returns bigint language sql security definer as $$ select count(*) from public.docs where coll = 'co/gd/voice' and data->>'kind' = 'mood' $$;
create function im(n int default 20) returns text language sql as $$ select 'data:image/jpeg;base64,' || repeat('A', n) $$;
set role anon;
select ck('no table can be read from a phone', fails('select * from docs') and fails('select * from link_phones') and fails('select * from link_codes') and fails('select * from staff_pins'));
select ck('helpers are closed', fails($$select _sl_view('gd','a')$$) and fails($$select _sl_put('co/x/y','{}')$$) and fails($$select _sl_people('gd')$$) and fails($$select staff_link_code('gd','a')$$) and fails($$select _pin_try('gd','a','3333')$$));
select ck('unknown phone', sl('none','load')->>'error' = 'phone' and staff_link(null,'load')->>'error' = 'phone');
select ck('a code works once', staff_link(null,'join','{"code":"12345678"}')->>'error' = 'code');
select ck('nothing before the PIN', sl('a','load')->>'error' = 'pin' and sl('a','say','{"id":"aaaaaa1","ch":"all~gd","text":"x"}')->>'error' = 'pin' and sl('c1','shoot_load')->>'error' = 'pin');
select ck('wrong PIN', sl('a','pin','{"pin":"0000"}')->>'error' = 'wrong');
select ck('right PIN', sl('a','pin','{"pin":"3333"}') @> '{"ok":true,"must_change":false}');
select ck('first PIN must be changed', sl('b','pin','{"pin":"4444"}') @> '{"ok":true,"must_change":true}' and sl('b','load')->>'error' = 'pin');
select ck('new PIN rules', sl('b','newpin','{"pin":"4444","new":"4444"}')->>'error' = 'same' and sl('b','newpin','{"pin":"4444","new":"12"}')->>'error' = 'format' and sl('b','newpin','{"pin":"1","new":"4545"}')->>'error' = 'wrong');
select ck('new PIN', sl('b','newpin','{"pin":"4444","new":"4545"}') @> '{"ok":true}');
select sl('b','pin','{"pin":"4545"}'), sl('own','pin','{"pin":"1111"}'), sl('c1','pin','{"pin":"5555"}');
select ck('own work only', (select string_agg(x->>'id', ',') from jsonb_array_elements(sl('a','load')->'work') x) = 'o1');
select ck('no price, no phone number, no other company', sl('a','load')::text !~ '5000|2500|0771111111|ccf only|Crew|M & A|"phones": \[' and sl('c1','load')::text !~ 'Anu|Bala|Mrs|0772222222|between a');
select ck('chats: own ones, no job chats', (select string_agg(x->>'text', ',') from jsonb_array_elements(sl('a','load')->'chat') x) = 'between a and b,to a' and (select string_agg(x->>'text', ',') from jsonb_array_elements(sl('c1','load')->'chat') x) = 'ccf only');
select ck('people without those who left or freelancers', (select string_agg(x->>'id', ',') from jsonb_array_elements(sl('a','load')->'people') x) = 'owner,a,b,m' and (select string_agg(x->>'id', ',') from jsonb_array_elements(sl('c1','load')->'people') x) = 'vasanth,c1,c2');
select ck('staff cannot act as Vasanth or look at the other company', sl('a','decide','{"id":"leave01","yes":true}')->>'error' = 'owner' and sl('a','code','{"sid":"b"}')->>'error' = 'owner' and sl('a','assign','{"job":"o1","to":"b"}')->>'error' = 'owner' and sl('a','load','{"co":"ccf"}')->>'co' = 'gd');
-- chat
select ck('chat only where one belongs', sl('a','say','{"id":"aaaaaa1","ch":"all~ccf","text":"x"}')->>'error' = 'ch' and sl('a','say','{"id":"aaaaaa1","ch":"dm~b~vasanth","text":"x"}')->>'error' = 'ch' and sl('a','say','{"id":"aaaaaa1","ch":"dm~a~c1","text":"x"}')->>'error' = 'ch' and sl('a','say','{"id":"aaaaaa1","ch":"all","text":"x"}')->>'error' = 'ch');
select sl('a','say','{"id":"aaaaaa2","ch":"dm~a~vasanth","text":"hello"}'), sl('a','say','{"id":"aaaaaa2","ch":"dm~a~vasanth","text":"hello"}');
select ck('sent once, from the person of the phone', (select count(*) = 1 and bool_and(x->>'from' = 'a') from jsonb_array_elements(sl('own','load')->'chat') x where x->>'text' = 'hello'));
select ck('read', sl('own','read','{"ch":"dm~a~vasanth"}') @> '{"ok":true}' and sl('a','load')->'seen' ? 'dm~a~vasanth');
-- handing over
select ck('cannot give away another person’s job', sl('a','give','{"id":"give001","job":"o2","to":"b"}')->>'error' = 'gone' and sl('a','give','{"id":"give001","job":"o1","to":"c1"}')->>'error' = 'who' and sl('a','give','{"id":"give001","job":"o1","to":"owner"}')->>'error' = 'who');
select sl('a','give','{"id":"give001","job":"o1","to":"b"}');
select ck('still mine until yes', jsonb_array_length(sl('a','load')->'work') = 1 and sl('b','load')->'gives'->0->>'st' = 'asked');
select ck('only the asked person can answer', sl('a','answer','{"id":"give001","yes":true}')->>'error' = 'gone');
select ck('said yes', sl('b','answer','{"id":"give001","yes":true}') @> '{"ok":true}' and sl('b','answer','{"id":"give001","yes":true}') @> '{"ok":true}' and sl('b','answer','{"id":"give001","yes":false}')->>'error' = 'gone');
select ck('the job moved, the rest of the bill stayed', dt('co/gd/orders/o1') @> '{"assignee":"b","total":5000,"phone":"0771111111"}' and jsonb_array_length(dt('co/gd/orders/o1')->'log') = 1);
-- photos, files, voice, delete
select sl('a','say',jsonb_build_object('id','photo01','ch','dm~a~vasanth','img',im())), sl('a','say',jsonb_build_object('id','voice01','ch','dm~a~vasanth','aud','data:audio/webm;codecs=opus;base64,AAAA','secs',7,'imp',true)), sl('a','say',jsonb_build_object('id','file001','ch','dm~a~b','file',jsonb_build_object('name','Bill <1>.pdf','data','data:application/octet-stream;base64,QUJD')));
select ck('photo, voice and file arrive without their weight', (select count(*) filter (where x->>'img' = '1' and x->>'text' = '') = 1 and count(*) filter (where x->>'aud' = '1' and x->>'secs' = '7' and x->>'imp' = '1') = 1 from jsonb_array_elements(sl('own','load')->'chat') x) and sl('own','load')::text !~ 'base64' and (select x->'file'->>'name' = 'Bill _1_.pdf' from jsonb_array_elements(sl('b','load')->'chat') x where x ? 'file'));
select ck('opened only by the two', sl('own','media','{"kind":"chat","mid":"dm~a~vasanth~photo01"}')->>'data' = im() and sl('b','media','{"kind":"chat","mid":"dm~a~b~file001"}')->>'data' like '%QUJD' and sl('b','media','{"kind":"chat","mid":"dm~a~vasanth~photo01"}')->>'error' = 'gone' and sl('c1','media','{"kind":"chat","mid":"dm~a~b~file001"}')->>'error' = 'gone' and sl('own','media','{"kind":"chat","mid":"dm~a~b~file001"}')->>'error' = 'gone');
select ck('only plain types', sl('a','say','{"id":"badimg1","ch":"dm~a~b","img":"data:image/svg+xml;base64,AAAA"}')->>'error' = 'file' and sl('a','say','{"id":"badimg2","ch":"dm~a~b","img":"data:image/jpeg;base64,\"><b>"}')->>'error' = 'file' and sl('a','say','{"id":"badfil1","ch":"dm~a~b","file":{"name":"a.html","data":"data:application/octet-stream;base64,AA"}}')->>'error' = 'file' and sl('a','say',jsonb_build_object('id','bigimg1','ch','dm~a~b','img',im(800000)))->>'error' = 'file');
select ck('voice only with Vasanth', sl('a','say','{"id":"voice02","ch":"dm~a~b","aud":"data:audio/mp4;base64,AAAA"}')->>'error' = 'ch' and sl('a','say','{"id":"voice03","ch":"all~gd","aud":"data:audio/mp4;base64,AAAA"}')->>'error' = 'ch');
select ck('delete: own only', sl('b','unsay','{"id":"del0001","mid":"dm~a~b~file001"}')->>'error' = 'gone' and sl('a','unsay','{"id":"del0002","mid":"dm~a~b~file001"}') @> '{"ok":true}' and dt('co/ccf/chat/dm~a~b~file001') is null and dt('co/gd/linkfile/file001') is null and sl('b','load')::text !~ 'Bill _1_');
-- ideas, voice, mood
select sl('a','idea',jsonb_build_object('id','idea001','title','Uniform','text','why','img',im())), sl('b','like','{"id":"like001","idea":"idea001","on":true}'), sl('b','comment','{"id":"comm001","idea":"idea001","text":"good"}');
select ck('idea on the board', sl('own','board')->'ideas'->0 @> '{"id":"idea001","by":"a","imgs":1,"likes":["b"],"st":"new"}' and sl('own','board')->'ideas'->0->'notes'->0->>'text' = 'good' and dt('co/ccf/ideas/idea001')->>'co' = 'gd' and jsonb_array_length(sl('c1','board')->'ideas') = 0 and sl('c1','media','{"kind":"idea","mid":"idea001"}')->>'error' = 'gone' and sl('b','media','{"kind":"idea","mid":"idea001"}')->>'data' = im());
select ck('only Vasanth approves', sl('a','ideast','{"idea":"idea001","st":"ok"}')->>'error' = 'owner' and sl('own','ideast','{"idea":"idea001","st":"ok"}') @> '{"ok":true}' and dt('co/ccf/ideas/idea001')->>'st' = 'ok');
select sl('a','voice','{"id":"voix001","kind":"idea","text":"private words"}'), sl('a','voice','{"id":"voix002","kind":"problem","text":"no name words","anon":true}'), sl('a','mood','{"id":"mood001","mood":2,"text":"tired"}'), sl('a','mood','{"id":"mood002","mood":4}');
select ck('only Vasanth and the person read it', sl('own','board')::text ~ 'private words' and sl('a','board')::text ~ 'private words' and sl('b','board')::text !~ 'private words|no name' and dt('co/gd/voice/voix002')->>'by' is null and moods() = 1);
select ck('answer comes back', sl('a','voiceans','{"vid":"voix001","text":"yes"}')->>'error' = 'owner' and sl('own','voiceans','{"vid":"voix001","text":"yes"}') @> '{"ok":true}' and sl('a','board')::text ~ '"reply": "yes"');
-- cleaning
select ck('cleaning shared out', (select count(*) = 4 and bool_and(sid in ('a','b')) and count(distinct sid) = 2 from cln()) and jsonb_array_length(sl('a','load')->'clean') = 4 and sl('c1','load')->'clean' = 'null');
select ck('done by the one whose turn it is', (select sl(case sid when 'a' then 'b' else 'a' end,'clean',jsonb_build_object('id','clean01','i',i,'day',dd(0)))->>'error' = 'gone' and sl(sid,'clean',jsonb_build_object('id','clean02','i',i,'day',dd(0))) @> '{"ok":true}' and dt('co/gd/tasks/cl~' || dd(0) || '~0') @> jsonb_build_object('kind','clean','st','done','doneBy',sid) from cln() where i = 0));
-- picture, story, information
select sl('a','pic',jsonb_build_object('id','pic0001','img',im())), sl('a','story',jsonb_build_object('id','story01','text','hi','img',im())), sl('b','storyseen','{"sid":"story01"}');
select ck('picture', (select x->>'pic' <> '' from jsonb_array_elements(sl('b','load')->'people') x where x->>'id' = 'a') and sl('b','media','{"kind":"pic","mid":"a"}')->>'data' = im() and sl('c1','media','{"kind":"pic","mid":"a"}')->>'error' = 'gone');
select ck('story in the own company', sl('a','load')->'stories'->0->'seen' = '["b"]' and sl('own','load')->'stories'->0->'seen' = '[]' and jsonb_array_length(sl('c1','load')->'stories') = 0 and sl('b','media','{"kind":"story","mid":"story01"}')->>'data' = im() and sl('c1','media','{"kind":"story","mid":"story01"}')->>'error' = 'gone' and sl('b','unstory','{"id":"unst001","sid":"story01"}')->>'error' = 'gone');
reset role; update docs set data = data || jsonb_build_object('ts', _sl_iso(now() - interval '25 hours')) where path = 'co/gd/story/story01'; set role anon;
select ck('gone after a day', jsonb_array_length(sl('b','load')->'stories') = 0 and sl('b','media','{"kind":"story","mid":"story01"}')->>'error' = 'gone' and sl('b','story','{"id":"story02","text":"x"}') @> '{"ok":true}' and dt('co/gd/story/story01') is null and dt('co/gd/linkfile/story01') is null);
select ck('information', sl('a','info','{"id":"info001","kind":"notices","text":"x"}')->>'error' = 'owner' and sl('own','info','{"id":"info001","kind":"notices","text":"Closed on Poya"}') @> '{"ok":true}' and sl('own','info','{"id":"info002","kind":"info","title":"Wifi","text":"Ask"}') @> '{"ok":true}' and sl('b','load')->'notices'->0->>'text' = 'Closed on Poya' and sl('b','load')->'info'->0->>'title' = 'Wifi' and jsonb_array_length(sl('c1','load')->'notices') = 0 and sl('own','info','{"id":"info001","kind":"notices"}') @> '{"ok":true}' and jsonb_array_length(sl('b','load')->'notices') = 0);
reset role; insert into docs(path, coll, updated_at, data) values ('co/gd/linkfile/lost001', 'co/gd/linkfile', now() - interval '3 days', '{"data":"x"}'); set role anon;
select ck('lost files are cleaned up', sl('b','say','{"id":"file009","ch":"dm~a~b","text":"","file":{"name":"a.txt","data":"data:application/octet-stream;base64,QQ=="}}') @> '{"ok":true}' and dt('co/gd/linkfile/lost001') is null and dt('co/gd/linkfile/file009') is not null);
-- the clock
select ck('clock in, lunch, back', sl('a','clock',jsonb_build_object('id','tapaaaa0001','type','in','ts',now(),'where','other','note','At a customer')) @> '{"ok":true}' and sl('a','clock',jsonb_build_object('id','tapaaaa0002','type','back','ts',now()))->>'error' = 'state' and sl('a','clock',jsonb_build_object('id','tapaaaa0003','type','lunch','ts',now())) @> '{"ok":true}' and sl('a','clock',jsonb_build_object('id','tapaaaa0003','type','lunch','ts',now())) @> '{"ok":true}');
select ck('same record as the management app', dt('co/gd/att/tapaaaa0001') @> '{"sid":"a","type":"in","by":"a"}' and jsonb_array_length(sl('a','load')->'taps') = 2 and sl('a','load')->'taps'->1->>'type' = 'lunch' and sl('a','load')->'here' = 'null');
select ck('Vasanth sees who is here and where', (select x->'taps'->0->>'type' = 'in' from jsonb_array_elements(sl('own','load')->'here') x where x->>'sid' = 'a') and sl('own','load')->'places'->0 @> '{"sid":"a","where":"other","note":"At a customer"}' and sl('own','load')->>'lateAt' ~ '^\d\d:10$' and jsonb_array_length(sl('own','load','{"co":"ccf"}')->'places') = 0);
select ck('fine, says Vasanth', sl('a','placeok','{"tap":"tapaaaa0001"}')->>'error' = 'owner' and sl('own','placeok','{"tap":"tapaaaa0001"}') @> '{"ok":true}' and jsonb_array_length(sl('own','load')->'places') = 0);
select ck('far from the studio', sl('own','studio','{"lat":6.9,"lng":79.86}') @> '{"ok":true}' and sl('b','clock',jsonb_build_object('id','tapbbbb0001','type','in','ts',now(),'where','studio')) @> '{"ok":true}' and jsonb_array_length(sl('own','load')->'places') = 0 and sl('a','clockplace','{"tap":"tapbbbb0001","lat":6.95,"lng":79.86,"acc":20}') @> '{"ok":true}' and jsonb_array_length(sl('own','load')->'places') = 0
  and sl('b','clockplace','{"tap":"tapbbbb0001","lat":6.95,"lng":79.86,"acc":20}') @> '{"ok":true}' and (sl('own','load')->'places'->0->>'dist')::int between 5400 and 5600 and not sl('own','load')->'places'->0 ? 'lat');
select ck('wedding crew too', sl('c1','clock',jsonb_build_object('id','tapcccc0001','type','in','ts',now(),'where','shoot')) @> '{"ok":true}' and dt('co/ccf/presence/c1~' || dd(0))->'ev'->0 @> '{"t":"in"}' and sl('c1','clock',jsonb_build_object('id','tapcccc0002','type','out','ts',now())) @> '{"ok":true}' and sl('c1','clock',jsonb_build_object('id','tapcccc0003','type','in','ts',now())) @> '{"ok":true}' and jsonb_array_length(sl('c1','load')->'taps') = 2);
-- alerts while the app is closed
reset role;
create function al(act text, a jsonb default '{}') returns jsonb language sql security definer as $$ select staff_alert(act, a) $$;
create function rings() returns text language sql security definer as $$ select coalesce(string_agg(x->>'k' || ':' || (x->>'co') || ':' || split_part(x->>'endpoint', '/', 4) || ':' || coalesce(x->>'name', ''), ' ' order by x->>'endpoint', x->>'k'), '') from jsonb_array_elements(staff_alert('take')) x $$;
create function sub(w text) returns jsonb language sql as $$ select sl(w, 'alerts', jsonb_build_object('endpoint', 'https://fcm.googleapis.com/' || w, 'p256dh', repeat('B', 87), 'auth', repeat('A', 22))) $$;
create function asked() returns bigint language sql security definer as $$ select count(*) from net.asked $$;
set role anon;
select ck('only the server may ask who rings', fails($$select staff_alert('keys')$$) and fails($$select * from link_push$$) and fails($$select _sl_wake()$$));
select ck('alerts wait for the key', sl('a','load')->'push' = 'null' and al('keys', '{"pub":"PUB","priv":"PRIV"}') = '{"pub":"PUB","priv":"PRIV"}' and al('keys', '{"pub":"NEW","priv":"NEW"}')->>'pub' = 'PUB' and sl('a','load')->>'push' = 'PUB' and sl('a','load')::text !~ 'PRIV');
select ck('only real alert services', sl('a','alerts','{"endpoint":"https://evil.example/x","p256dh":"x","auth":"y"}')->>'error' = 'sub' and sl('a','alerts',jsonb_build_object('endpoint','https://fcm.googleapis.com.evil.example/x','p256dh',repeat('B',87),'auth',repeat('A',22)))->>'error' = 'sub');
select rings(); select sub('a'), sub('b'), sub('own'), sub('c1');
select sl('b','say','{"id":"ring001","ch":"dm~a~b","text":"secret words"}'); select ck('one to one rings one phone, without the text', al('take')::text !~ 'secret' and rings() = '');
select sl('b','say','{"id":"ring002","ch":"dm~a~b","text":"x"}'); select ck('who: ', rings() = 'chat:gd:a:Bala');
select sl('a','say','{"id":"ring003","ch":"all~gd","text":"x"}'); select ck('team, not the writer, not the other company', rings() = 'chat:gd:b:Anu chat:gd:own:Anu');
select sl('c1','say','{"id":"ring004","ch":"dm~c1~vasanth","text":"x"}'); select ck('Vasanth from both companies', rings() = 'chat:ccf:own:Crew One');
select sl('a','sos','{"id":"ring005","kind":"sick","text":"Sick"}'); select ck('an emergency rings once', rings() = 'sos:gd:own:Anu'); select sl('a','sosoff','{"id":"ring005"}'); select rings();
select sl('a','leave',jsonb_build_object('id','ring006','days',jsonb_build_array(dd(60)),'why','other')); select ck('leave rings Vasanth only', rings() = 'leave:gd:own:Anu'); select sl('a','unleave','{"id":"ring006"}');
reset role; select asked() n0 \gset
insert into docs(path, coll, data) values ('co/ccf/chat/oldone', 'co/ccf/chat', '{"ch":"dm~a~b","from":"b","text":"x","ts":"2026-01-01T00:00:00.000Z"}'), ('co/gd/orders/quiet', 'co/gd/orders', '{"status":"delivered"}');
select ck('a backup put back rings nobody', asked() = :n0 and rings() = '');
alter table link_alert rename to link_alert_x; insert into docs(path, coll, data) values ('co/ccf/chat/ringx', 'co/ccf/chat', jsonb_build_object('ch', 'dm~a~b', 'from', 'b', 'text', 'x', 'ts', _sl_iso(now()))); alter table link_alert_x rename to link_alert;
select ck('a fault in the alerts never stops a message', dt('co/ccf/chat/ringx') is not null); delete from docs where path in ('co/ccf/chat/ringx', 'co/ccf/chat/oldone', 'co/gd/orders/quiet');
insert into docs(path, coll, data) values ('co/gd/holidays/' || left(dd(0), 7), 'co/gd/holidays', jsonb_build_object('days', jsonb_build_object(dd(0), 'Unduvap Full Moon Poya Day'))); select ck('Poya starts at 10', sl('own','load')->>'lateAt' = '10:10'); delete from docs where coll = 'co/gd/holidays'; set role anon;
select al('gone', '{"list":["https://fcm.googleapis.com/b"]}'); select sl('own','alerts'); select sl('a','say','{"id":"ring007","ch":"all~gd","text":"x"}'); select ck('switched off means quiet', rings() = '');
-- leave with work, approval
select ck('bad days', sl('b','leave','{"id":"leave01","days":[]}')->>'error' = 'days' and sl('b','leave','{"id":"leave01","days":["2020-01-01"]}')->>'error' = 'days' and sl('b','leave','{"id":"leave01","days":["x"]}')->>'error' = 'days');
select sl('b','leave',jsonb_build_object('id','leave01','days',jsonb_build_array(dd(1),dd(2)),'why','family','note','secret reason','work','[{"job":"o1","to":"a"},{"job":"o2","to":""},{"job":"o9","to":"a"}]'::jsonb)), sl('b','leave',jsonb_build_object('id','leave01','days',jsonb_build_array(dd(5))));
select ck('Vasanth sees it with the work', (sl('own','load')->'reqs'->0) @> '{"sid":"b","st":"wait"}' and jsonb_array_length(sl('own','load')->'reqs'->0->'work') = 2 and sl('own','load')->'reqs'->0->'work'->0->>'st' = 'asked' and sl('own','load')->'reqs'->0->'work'->1->>'st' = 'none');
select ck('others do not', jsonb_array_length(sl('a','load')->'reqs') = 0 and sl('a','load')::text !~ 'secret reason');
select ck('approve', sl('own','decide','{"id":"leave01","yes":true}') @> '{"ok":true}' and sl('own','decide','{"id":"leave01","yes":false}')->>'error' = 'gone');
select ck('roster changed on the server', dt('co/gd/roster/' || left(dd(1),7))->'leave'->'b' ? dd(1) and sl('a','load')->'off'->dd(2) ? 'b');
select ck('told in chat', (select count(*) = 1 from jsonb_array_elements(sl('b','load')->'chat') x where x->>'text' like 'Leave approved:%'));
select ck('Vasanth gives the open job', sl('own','assign','{"job":"o2","to":"a"}') @> '{"ok":true}' and dt('co/gd/orders/o2')->>'assignee' = 'a');
select sl('a','leave',jsonb_build_object('id','leave02','days',jsonb_build_array(dd(9)),'work','[{"job":"o2","to":"b"}]'::jsonb));
select ck('take back', sl('b','unleave','{"id":"leave02"}')->>'error' = 'gone' and sl('a','unleave','{"id":"leave02"}') @> '{"ok":true}' and jsonb_array_length(sl('own','load')->'reqs') = 0 and dt('co/gd/ownerq/sl-leave02') is null and not exists (select 1 from jsonb_array_elements(sl('b','load')->'gives') g where g->>'job' = 'o2' and g->>'st' = 'asked'));
-- emergency
select sl('a','sos','{"id":"sos0001","kind":"sick","text":"I am sick today"}'), sl('a','sos','{"id":"sos0001","kind":"sick","text":"I am sick today"}');
select ck('emergency reaches Vasanth with today’s work', jsonb_array_length(sl('own','load')->'sos') = 1 and sl('own','load')->'sos'->0->'work'->0->>'id' = 'o2' and (dt('co/ccf/chat/sos0001s')->>'imp')::boolean and dt('co/gd/ownerq/sl-sos0001')->>'status' = 'open');
select ck('seen', sl('own','seen','{"id":"sos0001"}') @> '{"ok":true}' and sl('a','load')->'sos'->0->>'seen' <> '' and jsonb_array_length(sl('own','load')->'sos') = 0);
select ck('cancel', sl('b','sosoff','{"id":"sos0001"}')->>'error' = 'gone' and sl('a','sosoff','{"id":"sos0001"}') @> '{"ok":true}' and jsonb_array_length(sl('a','load')->'sos') = 0);
-- Candid Cine Frame
select ck('own shoots', sl('c1','load')->'shoots'->0->>'venue' = 'Hall' and jsonb_array_length(sl('c1','load')->'work') = 0);
select sl('c1','leave',jsonb_build_object('id','leavec1','days',jsonb_build_array(dd(2)),'why','sick','work','[{"job":"j1~e","to":"c2"}]'::jsonb));
select ck('Vasanth, other company', sl('own','load','{"co":"ccf"}')->'reqs'->0->'work'->0 @> '{"to":"c2","name":"M & A"}' and sl('own','load','{"co":"ccf"}')::text !~ 'Anu|Bala');
select ck('approve in CCF', sl('own','decide','{"id":"leavec1","yes":true,"co":"ccf"}') @> '{"ok":true}' and dt('co/ccf/cfg/leave')->'list'->0 @> '{"who":"c1","kind":"sick"}' and sl('c1','load')->'off'->dd(2) ? 'c1');
select ck('Shoot records for the CCF team only', sl('a','shoot_load')->>'error' = 'co' and jsonb_array_length(sl('c1','shoot_load')->'rows') = 1);
select ck('Shoot save needs the newest copy', sl('c1','shoot_put','{"coll":"orders","sid":"s1","data":{"x":1},"ver":"old"}')->>'error' = 'ver');
select ck('Shoot save', sl('c1','shoot_put',jsonb_build_object('coll','orders','sid','s1','data','{"x":1}'::jsonb,'ver',sl('c1','shoot_get','{"coll":"orders","sid":"s1"}')->'row'->>'ver')) @> '{"ok":true}' and dt('co/ccf/shoot/orders/s1') = '{"x":1}');
select ck('Shoot only touches Shoot records', sl('c1','shoot_put','{"coll":"../gd","sid":"x","data":{},"ver":""}')->>'error' = 'id' and sl('c1','shoot_put','{"coll":"orders","sid":"a/b","data":{},"ver":""}')->>'error' = 'id' and sl('c1','shoot_get','{"coll":"who","sid":"x"}')->>'error' = 'id');
-- phones
select ck('code from Vasanth, once', (select staff_link(null,'join',jsonb_build_object('code', c)) @> '{"ok":true,"who":{"co":"gd","name":"Anu"}}' and staff_link(null,'join',jsonb_build_object('code', c))->>'error' = 'code' from (select sl('own','code','{"sid":"a"}')->>'code' c) q));
select ck('switch a phone off', (select bool_and(sl('own','phoneoff',jsonb_build_object('id', x->>'id')) @> '{"ok":true}') from jsonb_array_elements(sl('own','load')->'phones') x where x->>'sid' = 'a') and sl('a','load')->>'error' = 'phone');
select ck('5 wrong PINs lock', (select bool_or(sl('b','pin','{"pin":"0"}')->>'error' = 'locked') from generate_series(1,5)) and sl('b','pin','{"pin":"4545"}')->>'error' = 'locked');
select ck('guessing codes is stopped', (select count(*) filter (where staff_link(null,'join',jsonb_build_object('code', 90000000 + i))->>'error' = 'locked') > 0 from generate_series(1,40) i));
reset role;
update link_phones set pin_at = now() - interval '19 hours';
select ck('PIN again after 18 hours', sl('b','load')->>'error' = 'pin');
update docs set data = jsonb_set(data, '{list,2,active}', 'false') where path = 'co/gd/cfg/staff';
select ck('someone who left', sl('b','load')->>'error' = 'phone');
set role authenticated; select set_config('t.jwt', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated","email":"studio@x","session_id":"s1"}', false);
select ck('studio devices cannot read reasons or emergencies', (select count(*) = 0 from docs where path ~ '/(leaveask|sos|clockplace)/') and (select count(*) > 0 from docs where path like 'co/gd/orders/%') and fails($$insert into docs(path, coll, data) values ('co/gd/leaveask/zzzzzz','co/gd/leaveask','{}')$$));
select ck('the first code is only for the owner', fails($$select staff_link_code('gd','owner')$$));
select ck('studio devices open files but cannot write or remove them', (select count(*) > 0 from docs where path like 'co/gd/linkfile/%') and fails($$insert into docs(path, coll, data) values ('co/gd/linkfile/zzzzzz','co/gd/linkfile','{}')$$));
insert into docs(path, coll, data) values ('co/gd/linkfile/studiodoc1','co/gd/linkfile','{"data":"data:application/octet-stream;base64,aGVsbG8=","by":"b","ts":"x"}');
select ck('a studio computer can add a document, nothing else, and not change it', fails($$insert into docs(path, coll, data) values ('co/gd/linkfile/studiodoc2','co/gd/linkfile','{"data":"data:text/html;base64,aGVsbG8="}')$$) and fails($$insert into docs(path, coll, data) values ('co/gd/linkfile/studiodoc3','co/gd/linkfile',jsonb_build_object('data','data:application/octet-stream;base64,' || repeat('A',2900000)))$$));
update docs set data = '{}' where path = 'co/gd/linkfile/studiodoc1'; select ck('document unchanged', (select data->>'by' = 'b' from docs where path = 'co/gd/linkfile/studiodoc1'));
delete from docs where path like 'co/gd/linkfile/%'; select ck('files still there', (select count(*) > 0 from docs where path like 'co/gd/linkfile/%'));
select pin_check('gd','owner','1111',true);
select ck('owner can', length(staff_link_code('gd','owner')) = 8 and (select count(*) > 0 from docs where path ~ '/leaveask/'));
reset role; grant usage on schema public to digi_reader; create policy digi_reader_select on docs for select to digi_reader using (true);
select ck('the assistant''s reading account sees orders but not the private records', (select count(*) > 0 from docs where path ~ '/(leaveask|sos)/')); set role digi_reader;
select ck('assistant', (select count(*) = 0 from docs where path ~ '/(leaveask|sos|clockplace)/') and (select count(*) > 0 from docs where path like 'co/gd/orders/%')); reset role;
-- photos uploaded from the management app: off until the owner ticks it, only for people with the owner's tick, never a phone number; Confirm counts for the upload that was looked at
insert into docs(path, coll, data) values ('co/ccf/jobs/j9','co/ccf/jobs','{"no":"741","client":"Priya & Nathan","phone":"0773333333","status":"active","ups":{"at":"F0","finished":{"st":"check","folder":"F1","link":"https://drive.google.com/drive/folders/F1","by":"c1","ts":"2026-12-25T05:00:00.000Z","n":48,"log":[{"a":"in"}],"prev":{"st":"ok"}},"choose":{"st":"up","by":"c1","ts":"2026-12-25T05:00:00.000Z"}}}'),
 ('co/ccf/jobs/j8','co/ccf/jobs',jsonb_build_object('no','732','client','Old','status','done','ups',jsonb_build_object('finished',jsonb_build_object('st','ok','link','javascript:alert(1)','by','m','okBy','vasanth','n',3,'ts','2026-01-01T00:00:00.000Z','okTs',_sl_iso(now() - interval '2 days'))))),
 ('co/ccf/jobs/j7','co/ccf/jobs','{"no":"700","client":"Older","status":"done","ups":{"finished":{"st":"ok","link":"https://x","okTs":"2026-01-01T00:00:00.000Z"}}}');
insert into docs(path, coll, data) values ('co/ccf/cfg/settings','co/ccf/cfg','{}') on conflict do nothing;
create function upj() returns jsonb language sql as $$ select dt('co/ccf/jobs/j9')->'ups'->'finished' $$;
select phone('c1','ccf','c1') where not exists (select 1 from tk where who = 'c1'); update link_phones set off = false, pin_at = now(); update staff_pins set must_change = false, fails = 0, locked_until = null;
select ck('uploads: nothing while it is switched off', sl('own','load','{"co":"ccf"}')->'ups' = 'null' and sl('own','upok','{"co":"ccf","up":"j9~finished","ts":"2026-12-25T05:00:00.000Z"}')->>'error' = 'gone');
update docs set data = data || '{"photoUp":true}' where path = 'co/ccf/cfg/settings';
select ck('uploads: the owner, also without the Google part', jsonb_array_length(sl('own','load','{"co":"ccf"}')->'ups') = 2 and sl('c1','load')->'ups' = 'null' and sl('own','load')->'ups' = 'null');
create table office_people(co text, sid text, uploads boolean); insert into office_people values ('ccf','c1',false);
select ck('uploads: not without the tick', sl('c1','load')->'ups' = 'null' and sl('c1','upok','{"up":"j9~finished","ts":"2026-12-25T05:00:00.000Z"}')->>'error' = 'gone' and upj()->>'st' = 'check'); update office_people set uploads = true;
select ck('uploads: waiting first, names, only safe links, no phone number', sl('c1','load')->'ups'->0 @> '{"id":"j9~finished","no":"741","name":"Priya & Nathan","n":"48","st":"check","by":"Crew One","send":"https://drive.google.com/drive/folders/F1"}' and sl('c1','load')->'ups'->1 @> '{"no":"732","by":"Mala","okBy":"Vasanth","send":"","drive":""}' and sl('c1','load')::text !~ '0773333333|javascript');
select ck('uploads: only the one that was looked at', sl('c1','upok','{"up":"j9~finished","ts":"2026-12-25T04:00:00.000Z"}')->>'error' = 'gone' and sl('c1','upok','{"up":"j9~choose","ts":"2026-12-25T05:00:00.000Z"}')->>'error' = 'gone' and sl('c1','upok','{"up":"j9~at","ts":"x"}')->>'error' = 'gone' and sl('c1','upok','{}')->>'error' = 'gone');
select ck('uploads: confirmed, who and when', sl('c1','upok','{"up":"j9~finished","ts":"2026-12-25T05:00:00.000Z"}') @> '{"ok":true}' and upj() @> '{"st":"ok","okBy":"c1","n":48,"folder":"F1"}' and upj()->>'okTs' > '2026' and not upj() ? 'prev' and jsonb_array_length(upj()->'log') = 2 and dt('co/ccf/jobs/j9')->>'phone' = '0773333333' and dt('co/ccf/jobs/j9')->'ups'->>'at' = 'F0');
select ck('uploads: twice is no harm, Vasanth is told once', sl('c1','upok','{"up":"j9~finished","ts":"2026-12-25T05:00:00.000Z"}') @> '{"ok":true}' and sl('own','upok','{"co":"ccf","up":"j9~finished","ts":"2026-12-25T05:00:00.000Z"}')->>'error' = 'gone' and (select count(*) = 1 from docs where coll = 'co/ccf/chat' and data->>'text' like '%checked and confirmed: Job 741 Priya & Nathan, 48 finished photos%' and data->>'ch' = 'dm~c1~vasanth'));
\i tests/staff-calls.sql
\i tests/staff-claude.sql
\i tests/date-alert.sql
-- customer feedback: only Vasanth sees it, everything about it comes from the bill, and his phone rings for each one
\i setup-feedback.sql
\i setup-feedback-alert.sql
\i setup-feedback-alert.sql
insert into docs(path, coll, data) values ('co/gd/cfg/feedback','co/gd/cfg','{"pct":10,"cap":500,"days":30}') on conflict do nothing;
insert into docs(path, coll, data) values ('co/gd/orders/fbo1aaaa','co/gd/orders','{"no":"GD-9001","name":"Mrs. Rani","phone":"077 999 0001","by":"b","assignee":"a","status":"new","lines":[{"name":"Visa photo","qty":4}]}'),
 ('co/gd/orders/fbo2aaaa','co/gd/orders','{"no":"GD-9002","phone":"077 999 0002","noWa":true,"by":"b","status":"delivered","deliveredTs":"2026-12-26T05:00:00.000Z","lines":[{"name":"Frame"}]}');
update link_phones set off = false, pin_at = now(); delete from link_push; delete from link_alert; select sub('own'); select sub('a'); select sub('c1');
set role anon; select feedback_submit('fbo1aaaa', 5, '{}', '', 'ta'); reset role;
create temp table fbr as select x from jsonb_array_elements(staff_alert('take')) x;
select ck('feedback: only Vasanth rings', (select count(*) = 1 from fbr where x->>'k' = 'feedback' and x->>'endpoint' like '%/own' and x->>'ch' = 'fbo1aaaa' and x->>'imp' = 'false') and (select count(*) = 1 from fbr));
select ck('feedback: the alert has no name, number or words', (select x::text !~ 'Rani|999|GD-9' from fbr)); delete from fbr;
set role anon; select feedback_submit('fbo2aaaa', 3, '{Price}', 'Too long a wait', 'ta'); reset role;
insert into fbr select x from jsonb_array_elements(staff_alert('take')) x;
select ck('feedback: 3 stars rings as important', (select count(*) = 1 from fbr where x->>'k' = 'feedback' and x->>'imp' = 'true' and x->>'endpoint' like '%/own') and not exists (select 1 from fbr where x->>'k' = 'feedback' and x->>'endpoint' not like '%/own'));
create function fbk(i int) returns jsonb language sql as $$ select sl('own','load','{"co":"gd"}')->'fb'->i $$;
select ck('feedback: newest first, with the bill, who served and the discount', fbk(0) @> '{"id":"fbo2aaaa","no":"GD-9002","stars":3,"tags":["Price"],"comment":"Too long a wait","noWa":true,"item":"Frame","by":"b","got":"2026-12-26T05:00:00.000Z","vch":{"pct":10,"cap":500,"used":false}}' and fbk(1) @> '{"id":"fbo1aaaa","name":"Mrs. Rani","phone":"077 999 0001","item":"Visa photo × 4","who":"a","stars":5}' and not fbk(1) ? 'care');
select ck('feedback: never on a staff phone, never for the other company', sl('a','load')->'fb' = 'null' and sl('c1','load')->'fb' = 'null' and sl('a','load')::text !~ '9990001|999 0001|Rani' and sl('own','load','{"co":"ccf"}')->'fb' = 'null');
select ck('feedback: staff cannot answer it', sl('a','fbcare','{"fb":"fbo1aaaa","how":"msg"}')->>'error' = 'owner' and sl('c1','fbcare','{"fb":"fbo1aaaa","how":"msg"}')->>'error' = 'owner' and not dt('co/gd/feedback/fbo1aaaa') ? 'care');
select ck('feedback: what was done and what the customer said', sl('own','fbcare','{"co":"gd","fb":"fbo2aaaa","how":"call"}') @> '{"ok":true}' and sl('own','fbcare','{"co":"gd","fb":"fbo2aaaa","said":" The queue was long "}') @> '{"ok":true}' and fbk(0) @> '{"care":{"how":"call","by":"vasanth"},"said":"The queue was long","stars":3,"comment":"Too long a wait"}');
select ck('feedback: open again, and nothing odd', sl('own','fbcare','{"co":"gd","fb":"fbo2aaaa","how":"open"}') @> '{"ok":true}' and not fbk(0) ? 'care' and sl('own','fbcare','{"co":"gd","fb":"fbo2aaaa","how":"x"}')->>'error' = 'how' and sl('own','fbcare','{"co":"gd","fb":"nope"}')->>'error' = 'gone' and sl('own','fbcare','{"co":"ccf","fb":"fbo2aaaa","how":"msg"}')->>'error' = 'gone');
alter table link_alert rename to link_alert_x; insert into docs(path, coll, data) values ('co/gd/orders/fbo3aaaa','co/gd/orders','{"no":"GD-9003","phone":"0779990003"}'); set role anon; select feedback_submit('fbo3aaaa', 4, '{}', '', 'ta'); reset role; alter table link_alert_x rename to link_alert;
select ck('feedback: a fault in the alert never stops the customer', dt('co/gd/feedback/fbo3aaaa')->>'stars' = '4');
delete from pin_sessions; set role authenticated;
select ck('feedback: a studio device cannot read it, and cannot change it', (select count(*) = 0 from docs where path like 'co/gd/feedback/%') and fails($$insert into docs(path, coll, data) values ('co/gd/feedback/zzzzzz','co/gd/feedback','{}')$$));
select pin_check('gd','owner','1111',true); select ck('feedback: with Vasanth''s PIN it can', (select count(*) = 3 from docs where path like 'co/gd/feedback/%')); reset role;
\i tests/app-chat.sql
\i tests/swipe-reply.sql
-- the way back: everything of the staff link gone, the records and the closed doors stay; and it can be put in again
create temp table n0 as select count(*) n from docs;
\i undo-staff-link.sql
select ck('undo takes all of it away', not exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and (proname like '\_sl\_%' or proname like 'staff\_link%' or proname in ('staff_alert', 'staff_call', 'claude_need', 'claude_needs'))) and not exists (select 1 from pg_tables where schemaname = 'public' and tablename like 'link\_%'));
select ck('undo keeps the records and the private rules', (select count(*) from docs) = (select n from n0) and (select count(*) from pg_policies where tablename = 'docs' and policyname like 'staff link%') = 5 and to_regprocedure('public.pin_who()') is not null);
insert into docs(path, coll, data) values ('co/gd/chat/afterundo','co/ccf/chat','{"ch":"all~gd","from":"nila","text":"x"}');
\i setup-staff-link.sql
select ck('and back in again', length(staff_link_code('gd','owner')) = 8);

-- cleaning rota v2 (29 Dec 2026): planned from the roster only, the same answers as cleanToday() in app.js for the same people and days
reset role;
update docs set data = '{"list":[{"id":"owner","name":"Boss","role":"owner","pin":"x"},{"id":"monisha","name":"Mo","role":"counter"},{"id":"mathusha","name":"Ma","role":"counter"},{"id":"zambra","name":"Za","role":"studio"},{"id":"sagithyan","name":"Sa","role":"studio"},{"id":"dilukshan","name":"Di","role":"studio"},{"id":"m","name":"Mala","role":"accountant"}]}' where path = 'co/gd/cfg/staff';
create function cl2(d text) returns text language sql security definer as $$ select string_agg(job || '=' || sid, ' | ' order by i) from public._sl_clean(d) $$;
select ck('rota v2: 3 jobs, turned one place a day', cl2('2027-01-04') = 'Check and clean: Floor (sweep, then mop)=zambra | Check and clean: Eating area=sagithyan | Check and clean: Dustbins (empty & right bins)=dilukshan'
  and cl2('2027-01-05') = 'Check and clean: Floor (sweep, then mop)=sagithyan | Check and clean: Eating area=dilukshan | Check and clean: Dustbins (empty & right bins)=monisha');
insert into docs(path, coll, data) values ('co/gd/roster/2027-01','co/gd/roster','{"leave":{"zambra":["2027-01-04"]}}') on conflict (path) do update set data = excluded.data;
select ck('rota v2: someone on roster leave is skipped', cl2('2027-01-04') = 'Check and clean: Floor (sweep, then mop)=sagithyan | Check and clean: Eating area=dilukshan | Check and clean: Dustbins (empty & right bins)=monisha');
select ck('rota v2: older days keep the old rule', (select count(*) from public._sl_clean('2026-12-20')) = 4);
\i tests/staff-orders.sql
