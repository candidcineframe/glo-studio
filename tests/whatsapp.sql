-- Throwaway-database test for setup-whatsapp.sql (made-up people). Run: tests/whatsapp.sh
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
\i setup-whatsapp.sql
\i setup-whatsapp.sql
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function login(e text, s text) returns void language sql as $$ select set_config('t.jwt', jsonb_build_object('sub','00000000-0000-0000-0000-000000000001','role','authenticated','email',e,'session_id',s)::text, false) $$;
grant execute on function ck(text,boolean), login(text,text) to authenticated;
-- a PIN typed on a device, as pin_check() writes it
create function typed(s text, c text, i text, ago interval default '0') returns void language sql security definer as $$ delete from pin_sessions where session_id = s; insert into pin_sessions(session_id, co, sid, at) values (s, c, i, now() - ago) $$;
update staff_pins set must_change = false;
create function shut(t text) returns boolean language plpgsql as $$ begin execute format('select 1 from public.%I limit 1', t); return false; exception when insufficient_privilege then return true; end $$;
grant execute on function shut(text) to authenticated, anon;

set role service_role;
select ck('a new message', (wa_server('in','{"wid":"w1","phone":"94770000001","name":"Nila","kind":"text","body":"hello","ts":"1700000000"}')->>'id') is not null);
select ck('the same message again is kept once', wa_server('in','{"wid":"w1","phone":"94770000001","kind":"text","body":"hello","ts":"1700000000"}')->>'id' is null);
select ck('a photo', (wa_server('in', jsonb_build_object('wid','w2','phone','94770000002','kind','image','media','M9','mime','image/jpeg','ts',extract(epoch from now())::bigint::text))->>'id') is not null);
select ck('its file is still to be fetched', jsonb_array_length(wa_server('need')) = 1);
reset role; select login('owner@x','s1'); set role authenticated;
select ck('device signed in, no PIN: nothing', wa_list() is null and wa_get('94770000001') is null and wa_may('94770000001') is null);
select ck('tables closed to the app', shut('wa_chat') and shut('wa_msg'));
do $$ begin perform wa_server('need'); raise exception 'FAILED: the app may use the server part'; exception when insufficient_privilege then raise notice 'ok: server part closed to the app'; end $$;
reset role; select typed('s1','gd','owner'); set role authenticated;
select ck('the owner sees every customer', jsonb_array_length(wa_list()->'rows') = 2 and (wa_list()->'rows'->0->>'unread')::int = 1);
select ck('after 24 hours the chat is closed, before it is open', not (wa_may('94770000001')->>'open')::boolean and (wa_may('94770000002')->>'open')::boolean);
select ck('opening marks it read', jsonb_array_length(wa_get('94770000002')->'rows') = 1);
select ck('and the number is gone', (select (r->>'unread')::int from jsonb_array_elements(wa_list()->'rows') r where r->>'phone' = '94770000002') = 0);
select ck('name stays when Meta sends none', exists(select 1 from jsonb_array_elements(wa_list()->'rows') r where r->>'name' = 'Nila'));
reset role; select login('owner@x','s2'); select typed('s2','gd','b'); set role authenticated;
select ck('staff see nothing before the owner gives it', jsonb_array_length(wa_list()->'rows') = 0 and wa_get('94770000001') is null and not wa_give('94770000001','b'));
reset role; select login('owner@x','s1'); set role authenticated;
select ck('given to one person, not to somebody unknown', wa_give('94770000001','b') and not wa_give('94770000001','nobody') and not wa_give('94770000001','off'));
reset role; select login('owner@x','s2'); set role authenticated;
select ck('that person sees only that customer', jsonb_array_length(wa_list()->'rows') = 1 and wa_get('94770000001') is not null and wa_get('94770000002') is null and wa_may('94770000002') is null);
reset role; select typed('s2','gd','a'); set role authenticated;
select ck('another person sees nothing', jsonb_array_length(wa_list()->'rows') = 0);
reset role; select login('crew@x','s3'); set role authenticated;
select ck('Candid Cine Frame sees nothing', wa_list() is null and wa_get('94770000001') is null);
reset role; set role service_role;
select wa_server('sent', jsonb_build_object('id', wa_server('new','{"phone":"94770000002","body":"ok","sid":"owner"}')->'id', 'wid', 'o1'));
select wa_server('status','{"wid":"o1","status":"read"}'); select wa_server('status','{"wid":"o1","status":"delivered"}');
reset role; select ck('ticks never go backwards', (select status from wa_msg where wid = 'o1') = 'read');
select ck('a customer''s message can''t be given a tick', (select wa_server('status','{"wid":"w1","status":"failed"}') is not null) and (select status from wa_msg where wid = 'w1') = '');
set role anon; do $$ begin perform wa_list(); raise exception 'FAILED: anon may ask'; exception when insufficient_privilege then raise notice 'ok: not signed in: may not ask'; end $$;
-- bills
reset role;
insert into docs(path, coll, data) values ('co/gd/orders/x1','co/gd/orders','{"no":"GD-0001","total":500}'),('co/gd/cfg/settings','co/gd/cfg','{"whatsapp":"077"}') on conflict (path) do update set data = excluded.data;
reset role; select login('owner@x','s2'); select typed('s2','gd','a'); set role authenticated;
select ck('staff may send a bill only when it is switched on', not (wa_bill('x1')->>'on')::boolean and not (wa_bill('x1')->>'owner')::boolean and wa_bill('x1')->>'status' is null);
reset role; select set_config('t.jwt','',false); update docs set data = data || '{"waBill":true}' where path = 'co/gd/cfg/settings'; select login('owner@x','s2'); set role authenticated;
select ck('switched on', (wa_bill('x1')->>'on')::boolean);
reset role; select login('owner@x','s9'); set role authenticated; select ck('no PIN: no bill', wa_bill('x1') is null);
reset role; select login('crew@x','s3'); set role authenticated; select ck('Candid Cine Frame: no bill', wa_bill('x1') is null);
reset role; set role service_role;
select ck('the order and the settings', wa_server('order','{"id":"x1"}')->'order'->>'no' = 'GD-0001' and wa_server('order','{"id":"x1"}')->'settings'->>'whatsapp' = '077' and wa_server('order','{"id":"nope"}') is null);
create temp table b as select wa_server('new','{"phone":"94770000009","name":"Mala","body":"bill","sid":"a","ref":"bill:x1"}')->>'id' id;
select ck('a bill to a customer who never wrote', (select id from b) is not null);
select ck('the same bill is not sent twice', wa_server('new','{"phone":"94770000009","body":"bill","sid":"a","ref":"bill:x1"}')->>'id' is null and wa_server('new','{"phone":"94770000009","body":"bill","sid":"a","ref":"bill:x1","again":true}')->>'id' is null);
select wa_server('failed', jsonb_build_object('id', (select id from b), 'err', 'No WhatsApp'));
reset role; select login('owner@x','s2'); set role authenticated;
select ck('staff see that it failed and why', wa_bill('x1')->>'status' = 'failed' and wa_bill('x1')->>'err' = 'No WhatsApp');
reset role; set role service_role;
select ck('after a failure it can go again', wa_server('new','{"phone":"94770000009","body":"bill","sid":"a","ref":"bill:x1","again":true}')->>'id' is not null);
reset role; select login('owner@x','s1'); select typed('s1','gd','owner'); set role authenticated;
select ck('a customer who only got a bill is in the list, nothing unread', exists(select 1 from jsonb_array_elements(wa_list()->'rows') r where r->>'phone' = '94770000009'));
reset role; set role service_role; select wa_server('in','{"wid":"w9","phone":"94770000009","kind":"text","body":"thanks"}'); reset role; set role authenticated;
select ck('when the customer answers, the chat is there with the bill in it', jsonb_array_length(wa_get('94770000009')->'rows') = 3 and exists(select 1 from jsonb_array_elements(wa_list()->'rows') r where r->>'name' = 'Mala'));
-- the online store
reset role; select login('owner@x','s2'); select typed('s2','gd','a'); set role authenticated;
select ck('the bank account is the owner''s only', wa_bank() is null and wa_bank('{"bank":"B","name":"N","no":"9"}') is null);
reset role; select login('owner@x','s1'); select typed('s1','gd','owner'); set role authenticated;
select ck('the owner saves and reads it', wa_bank('{"bank":" Example Bank ","name":"N","no":"9"}')->>'bank' = 'Example Bank' and wa_bank()->>'no' = '9');
reset role; select set_config('t.jwt','',false);
create function og(i text, x jsonb default '{}') returns void language sql as $$ insert into docs(path, coll, data) values ('co/gd/orders/' || i, 'co/gd/orders', jsonb_build_object('no', 'OG-1', 'series', 'OG-', 'by', 'web', 'status', 'new', 'ts', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'web', '{"kind":"order"}'::jsonb) || x) $$;
select og('g0'); select ck('store switched off: nothing in the queue', not exists(select 1 from wa_due) and not exists(select 1 from net.woke));
update docs set data = data || '{"waStore":true}' where path = 'co/gd/cfg/settings';
select og('g1'); select og('g2', '{"ts":"2026-01-01T00:00:00.000Z"}');
select ck('a new order wakes the function, an old one put back does not', (select array_agg(ref) from wa_due) = array['order:g1'] and (select array_agg(url) from net.woke) = array['https://x.example/functions/v1/whatsapp']);
update docs set data = data || '{"details":"x"}' where path = 'co/gd/orders/g1'; update docs set data = data || '{"status":"ready"}' where path = 'co/gd/orders/g1'; update docs set data = data || '{"details":"y"}' where path = 'co/gd/orders/g1'; update docs set data = data || '{"status":"progress"}' where path = 'co/gd/orders/g1'; update docs set data = data || '{"status":"ready"}' where path = 'co/gd/orders/g1';
select ck('ready is told once', (select count(*) from wa_due where ref = 'ready:g1') = 1 and (select count(*) from net.woke) = 2);
update docs set data = data || '{"status":"ready"}' where path = 'co/gd/orders/x1'; select ck('counter orders do not come here', (select count(*) from wa_due) = 2);
set role service_role; create temp table u as select wa_server('due') j; reset role;
select ck('taken once, with order, account and address', jsonb_array_length((select j from u)) = 2 and (select j->0->'bank'->>'no' from u) = '9' and (select j->0->'order'->>'no' from u) = 'OG-1' and jsonb_array_length(wa_server('due')) = 0);
select wa_server('failed', jsonb_build_object('id', wa_server('new','{"phone":"94770000010","name":"Devi","body":"bank","ref":"store:order:g1"}')->'id', 'err', 'No WhatsApp'));
select login('owner@x','s1'); set role authenticated;
select ck('a store message that failed comes up in the owner''s list', exists(select 1 from jsonb_array_elements(wa_list()->'rows') r where r->>'name' = 'Devi' and (r->>'unread')::int = 1));
select ck('and on the order', wa_bill('g1')->'store'->>'order' = 'failed');
select ck('queue and account closed to the app', shut('wa_due') and shut('wa_set'));
reset role; select set_config('t.jwt','',false); drop table link_keys; select og('g3'); select ck('trouble here never stops an order', exists(select 1 from docs where path = 'co/gd/orders/g3'));
-- staff who see all customers, and a chat with somebody who wrote to another phone
select login('owner@x','s2'); select typed('s2','gd','a'); set role authenticated;
select ck('staff can''t tick themselves', wa_team('["a"]') is null and wa_team() is null and (wa_list()->>'all')::boolean = false);
select ck('no chat from photos of a customer they don''t see', not wa_start('94770000077','X', array[1,2]::bigint[]));
reset role; select login('owner@x','s1'); set role authenticated;
select ck('the owner ticks a person; unknown ones are left out', wa_team('["a","nobody","a"]') = '["a"]' and wa_team() = '["a"]');
reset role; select login('owner@x','s2'); set role authenticated;
select ck('that person sees all, but can''t give away and is not the owner', (wa_list()->>'all')::boolean and not (wa_list()->>'owner')::boolean and jsonb_array_length(wa_list()->'rows') >= 3 and wa_may('94770000001') is not null and not wa_give('94770000001','a') and wa_bank() is null);
reset role; create temp table ph as select id from wa_msg where wid = 'w2'; grant select on ph to authenticated; set role authenticated;
select ck('a chat with a new number, the photo goes along', wa_start('94770000077','Rani', array(select id from ph)));
select ck('it is in the list, closed, with the photo as a note', exists(select 1 from jsonb_array_elements(wa_list()->'rows') r where r->>'phone' = '94770000077' and r->>'name' = 'Rani' and (r->>'unread')::int = 0) and not coalesce((wa_get('94770000077')->>'open')::boolean, false)
  and wa_get('94770000077')->'rows'->0->>'status' = 'note' and wa_get('94770000077')->'rows'->0->>'kind' = 'image');
select ck('nonsense numbers are refused', not wa_start('077','', '{}') and not wa_start('94770000077x','', '{}'));
reset role; select wa_server('new','{"phone":"94770000077","body":"SP19","kind":"image","fname":"border:SP19","sid":"a"}');
select ck('a border goes down as a picture', exists(select 1 from wa_msg where phone = '94770000077' and kind = 'image' and fname = 'border:SP19' and status = 'sending'));
select login('owner@x','s1'); set role authenticated; select wa_team('[]'); reset role; select login('owner@x','s2'); set role authenticated;
select ck('tick taken away: closed at once', not exists(select 1 from jsonb_array_elements(wa_list()->'rows') r where r->>'phone' = '94770000002')); reset role;
