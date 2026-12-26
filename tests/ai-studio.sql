-- Throwaway-database test for setup-ai-studio.sql (made-up people and PINs). Run: tests/ai-studio.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role;
create schema auth; create schema extensions; create schema storage; create extension pgcrypto schema extensions;
create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('t.jwt', true),'')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
grant usage on schema auth, public, extensions, storage to anon, authenticated;
create table docs(path text primary key, coll text not null, data jsonb not null, ts text, updated_at timestamptz default now(), base_ver timestamptz);
grant select, insert, update, delete on docs to authenticated;
create table storage.objects(bucket_id text, name text);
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
\i setup-work-times.sql
\i setup-work-times.sql
set role authenticated; select ses('alone'); select pin_check('gd', 'owner', '1111', true);
select ck('work times alone: the live view works', work_now() = '{"ok":true,"people":[]}'); select ck('work times alone: no job screen, chat or place', to_regproc('desk_home') is null and to_regproc('chat_home') is null and to_regclass('clock_places') is null);
select ses(''); reset role;
\i setup-ai-studio.sql
\i setup-ai-studio.sql
\i setup-work-times.sql

set role anon;
select ck('no sign-in: nothing', fails($$select notice_mine('n123')$$) and fails('select * from notice_accepts'));
reset role; set role authenticated;
select ses('s1');
select ck('nobody typed a PIN', notice_mine('n123')->>'error' = 'login' and notice_accept('n123','en',repeat('w',30))->>'error' = 'login');
select pin_check('gd','b','4444',true);
select ck('not before the new PIN is chosen', notice_accept('n123','en',repeat('w',30))->>'error' = 'login');
select pin_check('gd','a','3333',true);
select ck('not yet accepted', notice_mine('n123') = '{"ok":true,"accepted":false}');
select ck('odd input is refused', notice_accept('N 1','en',repeat('w',30))->>'error' = 'notice' and notice_accept('n123','si',repeat('w',30))->>'error' = 'notice' and notice_accept('n123','en','')->>'error' = 'notice');
select ck('accepted', notice_accept('n123','ta',repeat('w',30),'aistudio','Mac') = '{"ok":true}');
select ck('remembered', notice_mine('n123') = '{"ok":true,"accepted":true}');
select ck('new words ask again', notice_mine('n124') = '{"ok":true,"accepted":false}');
select ck('the first one stays', notice_accept('n123','en',repeat('x',30))->>'ok' = 'true');
select ck('staff cannot read the list', (select count(*) from notice_accepts) = 0);
select ck('nobody writes it directly', fails($$insert into notice_accepts(co,sid,version,lang,words) values ('gd','m','n123','en','x')$$) and fails($$delete from notice_accepts$$) and fails($$update notice_accepts set sid = 'm'$$));
select ck('the helper is not reachable', fails('select _work_me()'));
select ses('s2'); select pin_check('ccf','c1','5555',true);
select ck('another person, another answer', notice_mine('n123') = '{"ok":true,"accepted":false}');
select ses('s3','crew@x');
select ck('a crew phone has no desk', notice_mine('n123')->>'error' = 'login');
select ses('s4'); select pin_check('gd','owner','1111',true);
select ck('the owner reads who, when and which words', (select count(*) = 1 and min(sid) = 'a' and min(lang) = 'ta' and min(words) = repeat('w',30) from notice_accepts));

-- ===== the job screen =====
reset role;
insert into docs(path, coll, data) values
 ('co/ccf/cfg/settings','co/ccf/cfg','{"jobFloor":700,"rates":{"editSilver":5100,"editGold":10100}}'),
 ('co/ccf/drives/d01','co/ccf/drives','{"id":"d01","name":"Drive 01"}'),
 ('co/ccf/jobs/aa','co/ccf/jobs','{"no":731,"title":"Wedding A","client":"Mrs A","phone":"0771234567","email":"a@x","notes":"secret note","status":"active","kind":"event","photo":true,"album":true,"video":true,"albumSheets":20,"events":[{"date":"2026-12-06"}],"steps":{"notified":{"ts":"2026-12-08T00:00:00Z","by":"c1","link":"https://drive.example/x"}},"drives":[{"drive":"d01","folder":"06 Wedding A"}]}'),
 ('co/ccf/jobs/bb','co/ccf/jobs','{"no":732,"title":"Wedding B","client":"Mr B","status":"active","kind":"event","photo":true,"album":true,"team":{"photo":"c2"},"steps":{}}'),
 ('co/ccf/jobs/cc','co/ccf/jobs','{"no":500,"title":"Old C","client":"Mr C","status":"done","kind":"event","photo":true,"album":false,"steps":{"edited":{"ts":"2026-01-01T00:00:00Z","by":"c1"}}}'),
 ('co/ccf/jobs/dd','co/ccf/jobs','{"no":733,"title":"Gone D","status":"cancelled","kind":"event","photo":true}'),
 ('co/ccf/money/aa','co/ccf/money','{"total":400000,"pays":[{"amt":50000}]}');
create function n(p text) returns bigint language sql security definer as $$ select count(*) from public.docs where path like p $$;
create function j(x jsonb, i text) returns jsonb language sql as $$ select o from jsonb_array_elements(x->'jobs') o where o->>'id' = i $$;
create function dd(p text) returns jsonb language sql security definer as $$ select data from public.docs where path = p $$;
set role authenticated;
select ses('none'); select ck('no PIN: no jobs', desk_home()->>'error' = 'login' and desk_act('aaaaaaaaaa11','aa','photo','work')->>'error' = 'login' and desk_new_job('aaaaaaaaaa11','Title')->>'error' = 'login' and desk_undo('aaaaaaaaaa11')->>'error' = 'login' and desk_folder('aa','M','/x')->>'error' = 'login' and desk_set('helpers','[]')->>'error' = 'login');
select ses('s2');
select ck('the active jobs, newest first', (select string_agg(o->>'id', ',') from jsonb_array_elements(desk_home()->'jobs') o) = 'bb,aa');
select ck('no price, phone, email or note', desk_home()::text !~ '077|400000|50000|secret|a@x');
select ck('parts, ticks, links and folder', j(desk_home(),'aa') @> '{"date":"2026-12-06","links":[{"name":"notified","url":"https://drive.example/x"}],"drives":[{"drive":"Drive 01","folder":"06 Wedding A"}],"parts":[{"part":"photo","who":null,"ticks":{"approval":{"by":"Crew One"}}},{"part":"album"},{"part":"video"}]}');
select ck('older ones by words or number', (select string_agg(o->>'id', ',') from jsonb_array_elements(desk_home('mr c')->'jobs') o) = 'cc' and j(desk_home('500'),'cc') is not null and desk_home('%')->'jobs' = '[]');
select ck('cancelled is not there', desk_home('733')->'jobs' = '[]' and desk_act('aaaaaaaaaa12','dd','photo','work')->>'error' = 'job');
select ck('start work', desk_act('aaaaaaaaaa13','aa','photo','work',null,now(),'aistudio') @> '{"ok":true,"done":true}');
select ck('nobody had it: taken, as in the Management app', dd('co/ccf/jobs/aa') @> '{"team":{"photo":"c1"},"log":[{"by":"c1","s":"took-photo"}],"phone":"0771234567"}');
select ck('seen as working', desk_home()->'working' @> '{"job":"aa","part":"photo"}' and j(desk_home(),'aa')->'live' @> '[{"who":"ccf:c1","name":"Crew One"}]');
select ck('sent again changes nothing', desk_act('aaaaaaaaaa13','aa','photo','work') @> '{"ok":true,"done":false}');
select ck('covering for somebody', desk_act('aaaaaaaaaa14','bb','photo','work') @> '{"done":true}');
select ck('the job stays theirs', dd('co/ccf/jobs/bb')->'team' = '{"photo":"c2"}' and desk_home()->'working'->>'job' = 'bb');
select ck('an older offline start does not win', desk_act('aaaaaaaaaa15','aa','photo','work',null,now() - interval '1 hour') @> '{"done":true}');
select ck('still on the newer one', desk_home()->'working'->>'job' = 'bb');
select ck('done', desk_act('aaaaaaaaaa16','aa','photo','done','Gold',now(),'aistudio') @> '{"done":true}');
select ck('the step is ticked with the level and its rate', dd('co/ccf/jobs/aa')->'steps'->'edited' @> '{"by":"c1","level":"Gold","amt":10100,"src":"aistudio"}' and dd('co/ccf/jobs/aa')->'steps' ? 'notified');
select ck('ticked already: nothing changes', desk_act('aaaaaaaaaa17','aa','photo','done') @> '{"ok":true,"done":false}' and desk_act('aaaaaaaaaa18','aa','photo','approval') @> '{"done":false}');
select ck('the pay is not in the answer', desk_act('aaaaaaaaaa19','aa','photo','done')::text !~ '10100');
select ck('printing waits for the final bill', desk_act('aaaaaaaaaa20','aa','album','printing')->>'error' = 'bill');
reset role; update docs set data = data || '{"final":true}' where path = 'co/ccf/money/aa'; set role authenticated;
select ck('then it goes', desk_act('aaaaaaaaaa20','aa','album','printing') @> '{"done":true}');
select ck('marked for the details', dd('co/ccf/jobs/aa')->'steps'->'printing' @> '{"chk":true}');
select ck('album designed with its sheets', desk_act('aaaaaaaaaa21','aa','album','done') @> '{"done":true}');
select ck('no pay on it yet, as there', dd('co/ccf/jobs/aa')->'steps'->'design' @> '{"sheets":20}' and not dd('co/ccf/jobs/aa')->'steps'->'design' ?| array['amt','chk']);
select ck('wrong part or tap', desk_act('aaaaaaaaaa22','bb','video','done')->>'error' = 'part' and desk_act('aaaaaaaaaa22','aa','photo','printing')->>'error' = 'act' and desk_act('A','aa','photo','done')->>'error' = 'id' and desk_act('aaaaaaaaaa22','aa',null,'done')->>'error' = 'part');
select ck('undo', desk_undo('aaaaaaaaaa21') @> '{"ok":true}');
select ck('the step is open again and both are in the log', not dd('co/ccf/jobs/aa')->'steps' ? 'design' and dd('co/ccf/jobs/aa')->'log' @> '[{"s":"design"},{"s":"undid-design"}]');
select ck('undo twice is fine', desk_undo('aaaaaaaaaa21') @> '{"ok":true}');
reset role; update docs set data = jsonb_set(data, '{steps,edited,cby}', '"vasanth"') where path = 'co/ccf/jobs/aa'; set role authenticated;
select ck('a step that was changed since stays', desk_undo('aaaaaaaaaa16')->>'error' = 'undo');
select ck('a new album job gets the next number', desk_new_job('nnnnnnnnnn01','Album E','Mrs E')->'job' @> '{"no":734,"title":"Album E","kind":"out","parts":[{"part":"album"}]}');
select ck('sent again: the same job', desk_new_job('nnnnnnnnnn01','Album E','Mrs E')->'job'->>'no' = '734' and n('co/ccf/jobs/%') = 5);
select ck('the team makes no events, and a title is needed', desk_new_job('nnnnnnnnnn02','Event','',  'event','2027-01-01')->>'error' = 'no' and desk_new_job('nnnnnnnnnn02',' ')->>'error' = 'details');
select ck('folder', desk_folder('aa','Mac 1','/Volumes/M2/731') @> '{"ok":true}' and desk_folder('aa','Mac 1','../x')->>'error' = 'folder' and desk_folder('zz','Mac 1','/x')->>'error' = 'job');
select ck('it comes back with the job', j(desk_home(),'aa')->'folders' = '[{"device":"Mac 1","path":"/Volumes/M2/731"}]');
select ck('settings are the owner''s', desk_set('helpers','["b"]')->>'error' = 'no' and (select count(*) from desk_moves) = 0 and (select count(*) from work_live) = 0);
select ck('nobody writes the tables directly', fails($$insert into work_live values ('ccf','c1','aa','photo',now())$$) and fails($$update desk_moves set sid = 'x'$$) and fails($$delete from job_folders$$) and fails($$insert into work_cfg(key,data) values ('helpers','["a"]')$$) and fails($$select _desk_job('aa','{}')$$));
select ses('s1'); select pin_check('gd','a','3333',true);
select ck('GLO staff see no Candid Cine Frame job', desk_home() @> '{"role":"none","jobs":[]}' and desk_home('731')->'jobs' = '[]' and desk_act('gggggggggg01','aa','album','work')->>'error' = 'no' and desk_folder('aa','M','/x')->>'error' = 'no');
select ses('s4');
select ck('the owner chooses helpers', desk_set('helpers','["a"]') @> '{"ok":true}' and desk_set('other','[]')->>'error' = 'details' and desk_set('shortcuts',null)->>'error' = 'details');
select ck('the owner makes an event', desk_new_job('nnnnnnnnnn03','Wedding F','','event','2027-01-10')->'job' @> '{"no":735,"date":"2027-01-10"}');
select ck('the owner is not put on a job by looking at it', desk_act('oooooooooo01','nnnnnnnnnn03','photo','work') @> '{"done":true}');
select ck('it stays free', dd('co/ccf/jobs/nnnnnnnnnn03')->'team' = '{}');
select ck('the owner reads who did what', (select count(*) > 5 from desk_moves) and (select count(*) = 2 from work_live));
select ses('s1');
select ck('a helper sees none at first, one by its exact number', desk_home() @> '{"role":"helper","jobs":[]}' and j(desk_home('731'),'aa') is not null and desk_home('wedding')->'jobs' = '[]');
select ck('and then the ones they work on', desk_act('gggggggggg02','bb','album','work') @> '{"done":true}');
select ck('only that one', (select string_agg(o->>'id', ',') from jsonb_array_elements(desk_home()->'jobs') o) = 'bb' and coalesce(dd('co/ccf/jobs/bb')->'team'->>'album','') = '');
select ck('a helper''s tick carries no pay', desk_act('gggggggggg03','bb','photo','done') @> '{"done":true}');
select ck('the owner decides that', dd('co/ccf/jobs/bb')->'steps'->'edited' @> '{"by":"a","level":"Silver"}' and not dd('co/ccf/jobs/bb')->'steps'->'edited' ? 'amt');
select ck('nobody undoes for another', desk_undo('aaaaaaaaaa20')->>'error' = 'undo');
select ck('gone home: on no job any more', desk_act('gggggggggg04',null,null,'stop') @> '{"done":true}');
select ck('nothing is shown as current', desk_home()->'working' = 'null');
-- The Management app saves an old copy: refused, so it fetches the new one and puts both together.
select ck('no tap is lost to an old copy', fails($$update docs set data = '{"no":732}', base_ver = '2020-01-01' where path = 'co/ccf/jobs/bb'$$));

-- ===== work times =====
reset role;
create function w(i text, a interval, b interval, act int, extra jsonb default '{}') returns jsonb language sql as $$ select jsonb_build_object('id', i, 'job', 'aa', 'part', 'photo', 'app', 'com.adobe.Photoshop', 'name', 'Photoshop', 'folder', '/v/731', 'files', '{"1.psd":60}'::jsonb, 'saved', '["1.psd"]'::jsonb, 'savedCount', 1, 'start', now() - a, 'end', now() - b, 'active', act, 'idle', 0) || extra $$;
create function rows() returns bigint language sql security definer as $$ select count(*) from public.work_sessions $$;
set role authenticated;
select ses('none'); select ck('work: no PIN, nothing', work_save('[]', now())->>'error' = 'login' and work_day()->>'error' = 'login');
select ses('s2');
select ck('work: saved', work_save(jsonb_build_array(w('wwwwwwwwww01', '3 minutes', '2 minutes', 60)), now(), 'Photoshop', 'Mac 1', 'aistudio') @> '{"ok":true,"bad":[]}');
select ck('work: the same row, longer', work_save(jsonb_build_array(w('wwwwwwwwww01', '3 minutes', '1 minute', 110)), now(), 'Photoshop') @> '{"ok":true,"bad":[]}');
select ck('work: still one row', rows() = 1);
select ck('work: moved to another job', work_save(jsonb_build_array(w('wwwwwwwwww01', '3 minutes', '1 minute', 110, '{"job":"bb"}')), now())->'bad' = '[]');
select ck('work: my day', work_day()->'rows'->0 @> '{"job":"bb","label":"732 · Wedding B","active":110,"files":{"1.psd":60},"saved":["1.psd"]}' and jsonb_array_length(work_day()->'rows') = 1);
select ck('work: bad rows come back, good ones are kept', work_save(jsonb_build_array(w('wwwwwwwwww02', '3 minutes', '1 minute', 5000), w('wwwwwwwwww03', '1 minute', '3 minutes', 1), w('X', '3 minutes', '1 minute', 1), w('wwwwwwwwww04', '3 minutes', '1 minute', 1, '{"start":"nonsense"}'), w('wwwwwwwwww05', '3 minutes', '1 minute', 5)), now())->'bad' = '["wwwwwwwwww02","wwwwwwwwww03","X","wwwwwwwwww04"]');
select ck('work: it is there', rows() = 2);
select ck('work: a Mac whose clock is an hour ahead', work_save(jsonb_build_array(w('wwwwwwwwww06', '-57 minutes', '-59 minutes', 60)), now() + interval '1 hour')->'bad' = '[]');
select ck('work: put right', (select (o->>'end')::timestamptz between now() - interval '2 minutes' and now() from jsonb_array_elements(work_day()->'rows') o where o->>'id' = 'wwwwwwwwww06'));
select ck('work: a job that is not there is left out, the time stays', work_save(jsonb_build_array(w('wwwwwwwwww07', '3 minutes', '1 minute', 5, '{"job":"zz"}')), now())->'bad' = '[]');
select ck('work: kept without the job', (select o->'job' = 'null' from jsonb_array_elements(work_day()->'rows') o where o->>'id' = 'wwwwwwwwww07'));
select ck('work: not a list, or not directly', work_save('{}', now())->>'error' = 'details' and fails($$insert into work_sessions(id,co,sid,app,app_name,start_at,end_at,active_s,idle_s) values ('x','ccf','c1','a','a',now(),now(),0,0)$$) and fails($$delete from work_sessions$$) and (select count(*) from work_sessions) = 0);
select ck('work: nobody else''s day', work_day(null, 'gd:a')->>'error' = 'no');
select ses('s1');
select ck('work: another person can''t change my row', work_save(jsonb_build_array(w('wwwwwwwwww01', '3 minutes', '0 minutes', 170)), now())->'bad' = '["wwwwwwwwww01"]' and jsonb_array_length(work_day()->'rows') = 0);
select ses('s4');
select ck('work: the owner sees all', (select count(*) = 4 from work_sessions) and jsonb_array_length(work_day(null, 'ccf:c1')->'rows') = 4 and (select app is null and seen_at is not null from work_live where co = 'ccf' and sid = 'c1'));
select ck('settings', desk_set('settings', '{"idleAfter":3,"lockAfter":10}') @> '{"ok":true}' and desk_set('settings', '[]')->>'error' = 'details');
select ck('settings come with the jobs', desk_home()->'settings' = '{"idleAfter":3,"lockAfter":10}');

-- ===== where somebody clocked in =====
reset role; create function places() returns bigint language sql security definer as $$ select count(*) from public.clock_places $$; set role authenticated;
select ses('none'); select ck('place: no PIN', clock_place('pppppppppp01', 'in', now(), 6.9, 79.8)->>'error' = 'login');
select ses('s2');
select ck('place: clock in', clock_place('pppppppppp01', 'in', now(), 6.9, 79.8, 40, 'Mac 1') = '{"ok":true}');
select ck('place: again, and a second one that day', clock_place('pppppppppp01', 'in', now(), 6.9, 79.8) = '{"ok":true}' and clock_place('pppppppppp02', 'in', now(), 1, 1) = '{"ok":true}');
select ck('place: going home, only the Mac''s name', clock_place('pppppppppp03', 'out', now(), null, null, null, 'Mac 1') = '{"ok":true}');
select ck('place: two in all', places() = 2);
select ck('place: nonsense', clock_place('pppppppppp04', 'lunch', now())->>'error' = 'details' and clock_place('pppppppppp04', 'in', now(), 100, 1)->>'error' = 'details' and clock_place('pppppppppp04', 'in', now(), 1)->>'error' = 'details' and clock_place('P', 'in', now())->>'error' = 'id');
select ck('place: staff read none, not even their own', (select count(*) from clock_places) = 0 and fails($$insert into clock_places(id,co,sid,type,at) values ('x','ccf','c1','in',now())$$));
select ses('s4'); select ck('place: the owner reads them', (select count(*) = 2 and count(lat) = 1 from clock_places where sid = 'c1'));

-- ===== chat =====
reset role;
create function chats(k text default '') returns text language sql security definer as $$ select coalesce(string_agg(split_part(path, '/', 4), ',' order by path), '') from public.docs where coll = 'co/ccf/chat' and data->>'ch' like k || '%' $$;
create function jobid() returns text language sql security definer as $$ select split_part(min(path), '/', 4) from public.docs where coll = 'co/ccf/jobs' $$;
set role authenticated;
select ses('none'); select ck('chat: no PIN', chat_home()->>'error' = 'login' and chat_send('mmmmmmmmmm01', 'all', 'x')->>'error' = 'login' and chat_open('all')->>'error' = 'login' and chat_read('all')->>'error' = 'login' and chat_picture('x')->>'error' = 'login');
select ses('s2');
select ck('chat: a message to the owner', chat_send('mmmmmmmmmm01', 'dm~c1~vasanth', ' Hello ') = '{"ok":true}');
select ck('chat: sent twice is one', chat_send('mmmmmmmmmm01', 'dm~c1~vasanth', 'Hello') = '{"ok":true}');
select ck('chat: kept where the Management app keeps it', chats('dm') = 'dm~c1~vasanth~mmmmmmmmmm01' and (select data->>'text' = 'Hello' and data->>'from' = 'c1' and data->>'ch' = 'dm~c1~vasanth' from docs where path = 'co/ccf/chat/dm~c1~vasanth~mmmmmmmmmm01'));
select ck('chat: not allowed', chat_send('mmmmmmmmmm02', 'dm~a~vasanth', 'x')->>'error' = 'no' and chat_send('mmmmmmmmmm02', 'dm~vasanth~c1', 'x')->>'error' = 'no' and chat_send('mmmmmmmmmm02', 'dm~a~c1', 'x')->>'error' = 'no' and chat_send('mmmmmmmmmm02', 'all~gd', 'x')->>'error' = 'no' and chat_send('mmmmmmmmmm02', 'job~nojob', 'x')->>'error' = 'no' and chat_send('mmmmmmmmmm02', 'other', 'x')->>'error' = 'no' and chat_send('mmmmmmmmmm02', 'dm~c1~c1', 'x')->>'error' = 'no');
select ck('chat: nonsense', chat_send('mmmmmmmmmm02', 'all', '  ')->>'error' = 'message' and chat_send('mmmmmmmmmm02', 'all', repeat('x', 2001))->>'error' = 'message' and chat_send('mmmmmmmmmm02', 'all', '', 'https://x/y.jpg')->>'error' = 'message' and chat_send('M', 'all', 'x')->>'error' = 'id');
select ck('chat: about a job, with a picture', chat_send('mmmmmmmmmm03', 'job~' || jobid(), 'Which cover?', 'data:image/jpeg;base64,AAAA') = '{"ok":true}');
select ck('chat: the list', (select array_agg(x->>'ch' order by n) from jsonb_array_elements(chat_home()->'chats') with ordinality t(x, n)) = array['all', 'all~ccf', 'dm~c1~vasanth', 'job~' || jobid()] and (chat_home()->'chats'->2->>'unread') = '0');
select ses('s4');
select ck('chat: the owner sees it as new', (select x->>'unread' = '1' and x->>'text' = 'Hello' from jsonb_array_elements(chat_home()->'chats') x where x->>'ch' = 'dm~c1~vasanth'));
select ck('chat: the job''s chat', (select x->>'unread' = '1' and x->>'kind' = 'job' from jsonb_array_elements(chat_home()->'chats') x where x->>'ch' = 'job~' || jobid()));
select ck('chat: picture only when asked', (chat_open('job~' || jobid())->'messages'->0) @> '{"picture":true,"text":"Which cover?","mine":false}' and not (chat_open('job~' || jobid())->'messages'->0 ? 'img') and chat_picture('job~' || jobid() || '~mmmmmmmmmm03')->>'data' = 'data:image/jpeg;base64,AAAA');
select ck('chat: read', chat_read('dm~c1~vasanth') = '{"ok":true}');
select ck('chat: no longer new', (select x->>'unread' = '0' from jsonb_array_elements(chat_home()->'chats') x where x->>'ch' = 'dm~c1~vasanth'));
select ck('chat: the answer', chat_send('mmmmmmmmmm04', 'dm~c1~vasanth', 'Yes') = '{"ok":true}');
select ses('s2');
select ck('chat: the answer arrives, mine is seen', (select x->>'unread' = '1' from jsonb_array_elements(chat_home()->'chats') x where x->>'ch' = 'dm~c1~vasanth') and jsonb_array_length(chat_open('dm~c1~vasanth')->'messages') = 2 and jsonb_array_length(chat_open('dm~c1~vasanth')->'messages'->0->'seen') = 1 and chat_open('dm~c1~vasanth')->'messages'->1->'seen' = 'null');
select ses('s1');
select ck('chat: a GLO person sees none of it', chat_open('dm~c1~vasanth')->>'error' = 'no' and chat_picture('dm~c1~vasanth~mmmmmmmmmm01')->>'error' = 'no' and chat_open('all~ccf')->>'error' = 'no' and chat_home()::text not like '%Hello%');

-- ===== the owner's live view =====
select ck('live: not for staff', work_now()->>'error' = 'no');
select ses('s2'); select ck('live: not for the CCF team', work_now()->>'error' = 'no');
select ses('s4'); select ck('live: the owner', (select jsonb_array_length(x->'places') = 2 from jsonb_array_elements(work_now()->'people') x where x->>'who' = 'ccf:c1'));
select ck('chat and live: helpers are not reachable', fails('select * from _chat_people()') and fails('select _chat_may(null, ''all'')'));

-- ===== the company of a computer =====
select ses('s9');
select ck('company: only a supervisor', desk_company('ccf', 'gd', 'gd', 'a', '3333')->>'error' = 'supervisor' and desk_company('ccf', 'gd', 'ccf', 'c1', '5555')->>'error' = 'supervisor' and desk_company('ccf', 'gd', 'gd', 'nobody', '1')->>'error' = 'supervisor');
select ck('company: the PIN counts', desk_company('ccf', 'gd', 'gd', 'm', '0000')->>'error' = 'wrong');
select ck('company: only the two', desk_company('x', 'gd', 'gd', 'm', '6666')->>'error' = 'company' and desk_company(null, 'gd', 'gd', 'm', '6666')->>'error' = 'company');
select ck('company: set and changed', desk_company('gd', null, 'gd', 'owner', '1111', 'Mac 1', 'aistudio') = '{"ok":true}' and desk_company('ccf', 'gd', 'gd', 'm', '6666', 'Mac 1', 'aistudio') = '{"ok":true}' and desk_company('ccf', 'ccf', 'gd', 'm', '6666', 'Mac 1', 'aistudio') = '{"ok":true}');
select ck('company: nobody is signed in by it', pin_who() = '' and notice_mine('n123')->>'error' = 'login');
select ses('s3', 'crew@x'); select ck('company: not from a crew phone', desk_company('ccf', 'gd', 'gd', 'm', '6666')->>'error' = 'login');
reset role;
select ck('company: two lines in the log', (select array_agg(who || '|' || co || '|' || device || '|' || detail order by id) from activity_log where action = 'changed company') = array['Boss|gd|Mac 1|aistudio · not set → GLO DIGITAL', 'Mala|ccf|Mac 1|aistudio · GLO DIGITAL → Candid Cine Frame']);
update staff_pins set must_change = true where sid = 'm'; set role authenticated; select ses('s9');
select ck('company: not with an old PIN', desk_company('gd', 'ccf', 'gd', 'm', '6666')->>'error' = 'change');

-- ===== work on a GLO album bill =====
reset role;
insert into docs(path, coll, data) values ('co/gd/orders/mx1', 'co/gd/orders', '{"no":"GD-0823","name":"Mrs G","album":{"size":"12x28"}}'), ('co/gd/orders/mx2', 'co/gd/orders', '{"no":"GD-0824","name":"Mr H"}');
set role authenticated; select ses('g1'); select pin_check('gd', 'a', '3333', true);
select ck('glo: any order counts', work_save(jsonb_build_array(w('gggggggggg01', '3 minutes', '1 minute', 60, '{"job":"gd:mx1","part":"photo"}'), w('gggggggggg02', '3 minutes', '1 minute', 60, '{"job":"gd:mx2","part":"photo"}'), w('gggggggggg03', '3 minutes', '1 minute', 60, '{"job":"gd:no"}'), w('gggggggggg04', '3 minutes', '1 minute', 60, '{"job":"bb"}')), now())->'bad' = '[]');
select ck('glo: with its number, part album', (select o @> '{"job":"gd:mx1","part":"album","label":"GD-0823 · Mrs G"}' from jsonb_array_elements(work_day()->'rows') o where o->>'id' = 'gggggggggg01'));
select ck('glo: an order without an album has no part', (select o @> '{"job":"gd:mx2","part":null,"label":"GD-0824 · Mr H"}' from jsonb_array_elements(work_day()->'rows') o where o->>'id' = 'gggggggggg02'));
select ck('glo: an order that is not there is left out; a helper''s CCF job stays', (select o->>'job' = 'bb' from jsonb_array_elements(work_day()->'rows') o where o->>'id' = 'gggggggggg04') and (select o->'job' = 'null' from jsonb_array_elements(work_day()->'rows') o where o->>'id' = 'gggggggggg03'));
select ses('g2'); select pin_check('ccf', 'c1', '5555', true);
select ck('glo: the CCF team''s time is taken', work_save(jsonb_build_array(w('gggggggggg05', '3 minutes', '1 minute', 60, '{"job":"gd:mx1"}')), now())->'bad' = '[]');
select ck('glo: their time is kept without it', (select o->'job' = 'null' from jsonb_array_elements(work_day()->'rows') o where o->>'id' = 'gggggggggg05'));
select ses('g3'); select pin_check('gd', 'owner', '1111', true);
select ck('glo: the owner sees it live', work_now()::text like '%GD-0823 · Mrs G%');
select ck('glo: helpers are not reachable', fails('select _work_label(''gd:mx1'')'));

-- ===== the GLO Photo app reports here too =====
reset role;
update docs set data = data || '{"total":4321,"phone":"0779998887"}' where path = 'co/gd/orders/mx2';
delete from work_sessions; delete from work_live;
set role authenticated; select ses('p1'); select pin_check('gd', 'a', '3333', true);
select ck('photo app: nothing before its own notice', work_save('[]', now(), null, 'PC 1', 'photoapp', 'gd:a', 'nphoto1')->>'error' = 'notice' and work_on('mx2', null, 'gd:a', 'nphoto1')->>'error' = 'notice');
select ck('photo app: AI Studio''s notice is not enough', notice_accept('nstudio1', 'en', repeat('w', 30), 'aistudio', 'Mac') = '{"ok":true}' and work_on('mx2', null, 'gd:a', 'nphoto1')->>'error' = 'notice');
select ck('photo app: its notice', notice_accept('nphoto1', 'en', repeat('p', 30), 'photoapp', 'PC 1') = '{"ok":true}');
select ck('photo app: on an order', work_on('mx2', null, 'gd:a', 'nphoto1') @> '{"ok":true,"done":true,"label":"GD-0824 · Mr H"}');
select ck('photo app: the same again keeps the start', work_on('mx2', null, 'gd:a', 'nphoto1') @> '{"ok":true,"done":false}');
select ck('photo app: only orders that are there, only this app', work_on('no', null, 'gd:a', 'nphoto1')->>'error' = 'job' and work_on('mx2', now(), 'gd:a', 'nphoto1', 'aistudio')->>'error' = 'details');
select ck('photo app: an old one from offline time changes nothing', work_on('mx1', now() - interval '1 hour', 'gd:a', 'nphoto1') @> '{"ok":true,"done":false}');
select ck('photo app: saved, never on a CCF job', work_save(jsonb_build_array(w('pppppppppp01', '10 minutes', '5 minutes', 240, '{"job":"gd:mx2","app":"glo-photo-studio","name":"GLO Photo app","idle":30}'), w('pppppppppp02', '5 minutes', '4 minutes', 60, '{"job":"bb"}')), now(), 'GLO Photo app', 'PC 1', 'photoapp', 'gd:a', 'nphoto1') @> '{"ok":true,"bad":[]}');
select ck('photo app: the CCF job is left out, the time stays', (select o->'job' = 'null' and o->>'src' = 'photoapp' from jsonb_array_elements(work_day()->'rows') o where o->>'id' = 'pppppppppp02'));
select ck('photo app: AI Studio does not take the order for its own job', desk_home()->'working' = 'null');
select ck('two apps: the one that sees nothing leaves the other', work_save('[]', now(), null, 'PC 1', 'aistudio') @> '{"ok":true}'); select ck('two apps: going home in AI Studio leaves the order', desk_act('pppppppppp99', null, null, 'stop') @> '{"done":false}');
select ck('two apps: AI Studio''s row', work_save(jsonb_build_array(w('pppppppppp03', '20 minutes', '15 minutes', 300, '{"job":null}')), now(), null, 'PC 1', 'aistudio')->'bad' = '[]');
select ck('two apps: both rows are taken', work_save(jsonb_build_array(w('pppppppppp04', '20 minutes', '14 minutes', 360, '{"job":"gd:mx2"}')), now(), 'GLO Photo app', 'PC 1', 'photoapp', 'gd:a', 'nphoto1')->'bad' = '[]');
select ck('two apps: the same minutes are counted once', (select (o->>'active')::int = 60 from jsonb_array_elements(work_day()->'rows') o where o->>'id' = 'pppppppppp04') and (select (o->>'active')::int = 300 from jsonb_array_elements(work_day()->'rows') o where o->>'id' = 'pppppppppp03'));
select ck('photo app: no price and no phone number', (work_day()::text || work_on('mx2', null, 'gd:a', 'nphoto1')::text || desk_home()::text) !~ '4321|0779998887');
select ses('p2'); select pin_check('ccf', 'c1', '5555', true);
select ck('photo app: not for the CCF team', work_save('[]', now(), null, 'PC 1', 'photoapp', 'ccf:c1', 'nphoto1')->>'error' = 'company' and work_on('mx2', null, 'ccf:c1', 'nphoto1')->>'error' = 'company');
select ses('p3'); select ck('photo app: no PIN, nothing', work_on('mx2', null, 'gd:a', 'nphoto1')->>'error' = 'login');
select pin_check('gd', 'owner', '1111', true);
select ck('photo app: not for the owner', work_on('mx2', null, 'gd:owner', 'nphoto1')->>'error' = 'company');
select ck('photo app: the owner sees it', (select x @> '{"src":"photoapp","job":"gd:mx2","label":"GD-0824 · Mr H","app":"GLO Photo app"}' from jsonb_array_elements(work_now()->'people') x where x->>'who' = 'gd:a') and work_now()::text !~ '4321|0779998887');
select ses('p1'); select ck('photo app: on none any more', work_on(null, null, 'gd:a', 'nphoto1') @> '{"ok":true,"done":true}'); select ck('photo app: once is enough', work_on(null, null, 'gd:a', 'nphoto1') @> '{"done":false}');
select ck('photo app: helpers are not reachable', fails('select _work_part(''gd:mx1'', null)') and fails('select _work_src(null, ''photoapp'')') and fails('select _work_twice(null)'));
select ck('photo app: only for the person it means', work_save('[]', now(), null, 'PC 1', 'photoapp', 'gd:b', 'nphoto1')->>'error' = 'person' and work_save('[]', now(), null, 'PC 1', 'photoapp', null, 'nphoto1')->>'error' = 'person' and work_on('mx2', null, 'gd:b', 'nphoto1')->>'error' = 'person' and work_save('[]', now(), null, 'Mac', 'aistudio', 'ccf:c1')->>'error' = 'person');
select ck('photo app: an older notice does not count', notice_accept('nphoto0', 'en', repeat('o', 30), 'photoapp', 'PC 1') = '{"ok":true}' and work_on('mx2', null, 'gd:a', 'nphoto2')->>'error' = 'notice' and work_on('mx2', null, 'gd:a')->>'error' = 'notice');
select ck('photo app: counts, no names', work_save(jsonb_build_array(w('pppppppppp05', '3 minutes', '1 minute', 60, '{"job":"gd:mx2","app":"glo-photo-studio","fileCount":7}')), now(), 'GLO Photo app', 'PC 1', 'photoapp', 'gd:a', 'nphoto1')->'bad' = '[]');
select ck('photo app: names that come anyway are dropped', (select o @> '{"files":{},"saved":[],"folder":null,"fileCount":7,"savedCount":1}' from jsonb_array_elements(work_day()->'rows') o where o->>'id' = 'pppppppppp05'));
select ck('photo app: "Opened in Photoshop" is a row of 0 seconds with its order, sent twice it stays one, and it adds no minutes',
  work_save(jsonb_build_array(w('pppppppppp06', '90 seconds', '90 seconds', 0, '{"job":"gd:mx2","app":"glo-photo-studio.photoshop","name":"Opened in Photoshop","idle":0}')), now(), 'GLO Photo app', 'PC 1', 'photoapp', 'gd:a', 'nphoto1') @> '{"ok":true,"bad":[]}'
  and work_save(jsonb_build_array(w('pppppppppp06', '90 seconds', '90 seconds', 0, '{"job":"gd:mx2","app":"glo-photo-studio.photoshop","name":"Opened in Photoshop","idle":0}')), now(), 'GLO Photo app', 'PC 1', 'photoapp', 'gd:a', 'nphoto1') @> '{"ok":true,"bad":[]}');
select ck('photo app: and it is in the person''s own day', (select count(*) = 1 and bool_and(x->>'name' = 'Opened in Photoshop' and x->>'job' = 'gd:mx2' and x->>'start' = x->>'end' and (x->>'active')::int = 0 and (x->>'idle')::int = 0) from jsonb_array_elements(work_day()->'rows') x where x->>'app' = 'glo-photo-studio.photoshop'));
select staff_clock('lunchtap0001', 'in', now(), 'photoapp') is not null; select staff_clock('lunchtap0002', 'lunch', now(), 'photoapp') is not null;
select ck('photo app: at lunch', work_save('[]', now(), 'Photoshop', 'PC 1', 'photoapp', 'gd:a', 'nphoto1')->>'last' = 'lunch');
reset role; select ck('photo app: not shown as working at lunch', (select app is null from work_live where co = 'gd' and sid = 'a'));

-- ===== how long it is kept =====
insert into work_sessions(id, co, sid, job, app, app_name, start_at, end_at, active_s, idle_s, src) select 'old' || n, 'gd', 'a', 'gd:mx2', 'a', 'a', now() - interval '200 days', now() - interval '200 days' + interval '1 hour', 600, 60, 'photoapp' from generate_series(1, 3) n;
select _work_clean(); select ck('keep: off, nothing goes', (select count(*) = 3 from work_sessions where id like 'old%') and (select count(*) = 0 from work_totals));
set role authenticated; select ck('keep: only the owner', work_keep(3)->>'error' = 'no' and fails('select _work_clean()'));
select ses('p3'); select ck('keep: never too short', work_keep(1)->>'error' = 'details'); select ck('keep: three months', work_keep(3) @> '{"ok":true,"months":3}');
select ses('p1'); select ck('keep: the next save cleans', work_save('[]', now(), null, 'PC 1', 'photoapp', 'gd:a', 'nphoto1') @> '{"ok":true}');
select ck('keep: staff cannot read the totals', (select count(*) from work_totals) = 0);
reset role; select ck('keep: old details became one total', (select count(*) = 0 from work_sessions where id like 'old%') and (select count(*) = 1 and max(active_s) = 1800 and max(idle_s) = 180 and max(job) = 'gd:mx2' from work_totals));
select ck('keep: the new ones stay', (select count(*) >= 5 from work_sessions));
select _work_clean(); select ck('keep: once a day', (select max(active_s) = 1800 from work_totals));
set role authenticated; select ses('p3'); select ck('keep: off again', work_keep(null) @> '{"ok":true,"months":null}');
