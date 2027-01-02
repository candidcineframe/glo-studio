-- Throwaway-database test for setup-ccf-whatsapp.sql (made-up people). Run: tests/ccf-whatsapp.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema extensions; create extension pgcrypto schema extensions;
create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('t.jwt', true),'')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
create schema storage; create table storage.buckets(id text primary key, name text, public boolean);
grant usage on schema auth, public, extensions to anon, authenticated, service_role;
create table docs(path text primary key, coll text, data jsonb, ts text, updated_at timestamptz default now());
create table activity_log(id bigserial, ts timestamptz default now(), co text, who text, device text, action text, detail text);
create table restricted_users(email text, company text, staff_id text);
create function my_staff() returns text language sql stable security definer as $$ select staff_id from public.restricted_users where email = lower(auth.jwt()->>'email') limit 1 $$;
create function _counter_ok(k text) returns boolean language sql as $$ select k = 'key' $$;
create function counter_pin_ok(k text, staff_id text, pin text) returns boolean language sql as $$ select false $$;
grant select, insert, update on docs to authenticated;
insert into restricted_users values ('crew@x','ccf','c1'),('gone@x','ccf','c9');
insert into docs(path, coll, data) values
 ('co/gd/cfg/staff','co/gd/cfg','{"list":[{"id":"owner","name":"Owner","role":"owner","pin":"1111"},{"id":"b","name":"Bala","role":"counter","pin":"5555"},{"id":"a","name":"Anusha","role":"accountant","pin":"2222"},{"id":"off","role":"studio","pin":"3333","active":false}]}'),
 ('co/ccf/cfg/team','co/ccf/cfg','{"list":[{"id":"c1","name":"Arun","role":"staff","pin":"4444"}]}');
\i setup-cfg-lock.sql
\i setup-pin.sql
\i setup-office-google.sql
create schema net; create table net.woke(url text, body jsonb); create function net.http_post(url text, body jsonb, headers jsonb, timeout_milliseconds int) returns bigint language sql as $$ insert into net.woke values (url, body); select 1::bigint $$;
create table link_keys(id int, url text, apikey text); insert into link_keys values (1, 'https://x.example/functions/v1/staff-alert', 'k');
create table link_push(phone text); insert into link_push values ('p1');
create table link_alert(id text primary key, at timestamptz default now(), co text, k text, who text, ch text, imp boolean, sent timestamptz);
create function _sl_wake() returns void language sql as $$ select 1 $$;
create table ccf_date_requests(id uuid default gen_random_uuid(), day date, bride text, groom text, phone text, venue text, created_at timestamptz default now());
insert into docs(path, coll, data) values ('co/ccf/jobs/j1','co/ccf/jobs','{"no":700,"phone":"077 000 0050","contacts":[{"name":"Amma","phone":"+94 77 000 0051"}]}'),('co/ccf/jobs/j2','co/ccf/jobs','{"no":701,"phone":"0770000052","status":"cancelled"}');
\i setup-ccf-whatsapp.sql
\i setup-ccf-whatsapp.sql
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function login(e text, s text) returns void language sql as $$ select set_config('t.jwt', jsonb_build_object('sub','00000000-0000-0000-0000-000000000001','role','authenticated','email',e,'session_id',s)::text, false) $$;
create function typed(s text, c text, i text) returns void language sql security definer as $$ delete from pin_sessions where session_id = s; insert into pin_sessions(session_id, co, sid, at) values (s, c, i, now()) $$;
update staff_pins set must_change = false;
create function shut(t text) returns boolean language plpgsql as $$ begin execute format('select 1 from public.%I limit 1', t); return false; exception when insufficient_privilege then return true; end $$;
create function waits(p text) returns boolean language sql volatile as $$ select wait from cw_chat where phone = p $$; create function rings() returns bigint language sql volatile as $$ select count(*) from link_alert $$;
create sequence w; create function msg(p text, b text default 'Hello', ago interval default '0') returns boolean language sql as $$ select coalesce((cw_server('in', jsonb_build_object('wid','w'||nextval('w'),'phone',p,'name','Nila','kind','text','body',b,'ts',extract(epoch from now()-ago)::bigint::text))->>'link')::boolean, false) $$;
create function st(p text) returns text language sql volatile as $$ select r->>'state' from jsonb_array_elements(cw_list()->'rows') r where r->>'phone' = p $$;
grant execute on all functions in schema public to authenticated, service_role; grant usage on sequence w to service_role;
revoke all on function public.cw_server(text, jsonb), public._cw_ring(text), public._cw_due(), public._cw_remind(), public._cw_booked(text), public._cw_started(text, timestamptz) from authenticated;

select ck('numbers written in any way are one person', _cw_phone('077 123 4567') = '94771234567' and _cw_phone('+94 77 1234567') = '94771234567' and _cw_phone('0094771234567') = '94771234567' and _cw_phone('771234567') = '94771234567' and _cw_phone('+61 481 955 360') = '61481955360');
select ck('both ticks are off at first, so nothing goes by itself', not msg('94770000001'));
select ck('and it waits for the owner, his phone rings', (select wait from cw_chat where phone = '94770000001') and (select count(*) from link_alert where k = 'cwa' and co = 'ccf') = 1);
select login('owner@x','s1'); set role authenticated;
select ck('signed in without PIN: nothing', cw_list() is null and cw_get('94770000001') is null and cw_may('94770000001') is null and not cw_done('94770000001') and cw_opts('{"auto":true}') is null);
select ck('tables closed', shut('cw_chat') and shut('cw_msg') and shut('cw_set'));
do $$ begin perform cw_server('due'); raise exception 'FAILED: server part open'; exception when insufficient_privilege then raise notice 'ok: server part closed to the app'; end $$;
reset role; select typed('s1','gd','b'); set role authenticated; select ck('GLO staff with a PIN: nothing', cw_list() is null and cw_may('94770000001') is null);
reset role; select typed('s1','gd','a'); set role authenticated; select ck('the accountant: nothing', cw_list() is null and cw_get('94770000001') is null and cw_opts() is null);
reset role; select login('crew@x','s3'); set role authenticated; select ck('Candid Cine Frame crew: nothing', cw_list() is null and cw_get('94770000001') is null);
reset role; select login('owner@x','s1'); select typed('s1','gd','owner'); set role authenticated;
select ck('the owner sees it', st('94770000001') = 'wait' and jsonb_array_length(cw_get('94770000001')->'rows') = 1);
select ck('no answer needed', cw_done('94770000001') and st('94770000001') = 'done');
select ck('he switches both on', cw_opts('{"auto":true}')->>'auto' = 'true' and cw_opts('{"remind":true}') = '{"auto":true,"remind":true}');
reset role;
select ck('an earlier chat does not get the link', not msg('94770000001'));
select ck('a new inquiry gets the link and does not wait', msg('94770000002') and not waits('94770000002'));
select ck('no ring for it', rings() = 1);   -- number 1 rang less than 10 minutes ago
select ck('the link is written once', (cw_server('new','{"phone":"94770000002","body":"L","auto":"link"}')->>'id') is not null and (cw_server('new','{"phone":"94770000002","body":"L","auto":"link"}')->>'id') is null);
select cw_server('sent', jsonb_build_object('id', (select id from cw_msg where phone = '94770000002' and auto = 'link'), 'wid', 'o1'));
select ck('link sent shows', st('94770000002') = 'link');
select ck('a second message: no second link, he is asked', not msg('94770000002','Do you travel to Jaffna?') and st('94770000002') = 'wait' and rings() = 2);
select ck('more at once do not ring again', not msg('94770000002','?') and rings() = 2);
select cw_server('sent', jsonb_build_object('id', cw_server('new','{"phone":"94770000002","body":"Yes"}')->>'id', 'wid', 'o2'));
select ck('his answer turns it to replied', st('94770000002') = 'done');
select ck('a customer with a job gets no link', not msg('94770000050') and not msg('94770000051') and st('94770000050') = 'wait');
select ck('a cancelled job is a new inquiry', msg('94770000052'));
select ck('an old message that Meta brings late gets no link', not msg('94770000060','Hi','1 day'));
select ck('the link failed: he is asked', msg('94770000003')); select cw_server('failed', jsonb_build_object('id', cw_server('new','{"phone":"94770000003","body":"L","auto":"link"}')->>'id', 'err', 'No card')); select ck('and it waits', st('94770000003') = 'wait');
select ck('the same message twice is kept once', cw_server('in','{"wid":"w1","phone":"94770000001","kind":"text","body":"x"}') = '{}');
-- reminders: made by hand, 49 hours old
create function old(p text, h int) returns void language sql as $$ delete from cw_chat where phone = p; insert into cw_chat(phone, first_at, last_in, linked_at) values (p, now() - make_interval(hours => h), now() - make_interval(hours => h), now() - make_interval(hours => h));
 insert into cw_msg(phone, body, at) values (p, 'Hi', now() - make_interval(hours => h, secs => 5)); insert into cw_msg(phone, out, auto, status, at) values (p, true, 'link', 'read', now() - make_interval(hours => h)) $$;
select old('94770000011',49), old('94770000012',20), old('94770000013',49), old('94770000014',49), old('94770000015',200), old('94770000016',49), old('94770000017',49);
insert into ccf_date_requests(day, bride, groom, phone, venue, created_at) values ('2027-05-01','Swetha','Karthik','077 000 0013','Hall', now() - interval '30 hours');
insert into cw_msg(phone, body) values ('94770000014','I will look'); update cw_msg set status = 'failed' where phone = '94770000016' and auto = 'link';
insert into docs(path, coll, data) values ('co/ccf/jobs/j9','co/ccf/jobs','{"phone":"0770000017"}');
select ck('started shows with the day and names', st('94770000013') = 'started' and (select r->'start'->>'names' from jsonb_array_elements(cw_list()->'rows') r where r->>'phone' = '94770000013') = 'Swetha & Karthik');
select extract(hour from now() at time zone 'Asia/Colombo') between 9 and 18 as day \gset
\if :day
\else
 -- it is night now: the same check with the hour taken out, and one that night sends nothing
 select ck('nothing goes out at night', not exists (select 1 from _cw_due()));
 do $$ begin execute replace(pg_get_functiondef('_cw_due()'::regprocedure), 'between 9 and 18', 'between 0 and 24'); end $$;
\endif
select ck('only the one who did not start, did not write, has no job, 2 to 5 days', (select array_agg(x) from _cw_due() x) = array['94770000011']);
select _cw_remind(); select ck('the function is woken', (select url from net.woke order by url limit 1) like '%/ccf-whatsapp');
select ck('taken once', cw_server('due') = '["94770000011"]' and cw_server('due') = '[]'); select ck('reminded shows', st('94770000011') = 'remind');
select old('94770000018',49); select login('owner@x','s1'); select cw_opts('{"remind":false}'); select ck('switched off: nobody', cw_server('due') = '[]');
drop table link_push; select ck('a fault in the alert never stops a message', not msg('94770000070','Hi','1 day') and waits('94770000070'));
