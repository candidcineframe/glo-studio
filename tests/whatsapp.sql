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
