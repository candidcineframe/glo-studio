-- Throwaway-database test for setup-pin.sql (made-up people and PINs). Run: tests/pin.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role;
create schema auth; create schema extensions; create extension pgcrypto schema extensions;
create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('t.jwt', true),'')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
grant usage on schema auth, public, extensions to anon, authenticated;
create table docs(path text primary key, coll text, data jsonb, ts text, updated_at timestamptz default now());
create table activity_log(id bigserial, ts timestamptz default now(), co text, who text, device text, action text, detail text);
create table restricted_users(email text, company text, staff_id text);
create function my_staff() returns text language sql stable security definer as $$ select staff_id from public.restricted_users where email = lower(auth.jwt()->>'email') limit 1 $$;
create function _counter_ok(k text) returns boolean language sql as $$ select k = 'key' $$;
create function counter_pin_ok(k text, staff_id text, pin text) returns boolean language sql as $$ select false $$;
grant select, insert, update on docs to authenticated;
insert into restricted_users values ('crew@x','ccf','c1');
insert into docs(path, coll, data) values
 ('co/gd/cfg/staff','co/gd/cfg','{"list":[{"id":"owner","role":"owner","pin":"1111"},{"id":"a","role":"studio","pin":"2222"},{"id":"off","role":"studio","pin":"3333","active":false}]}'),
 ('co/ccf/cfg/team','co/ccf/cfg','{"list":[{"id":"c1","role":"staff","pin":"4444"},{"id":"c2","role":"staff","pin":"5555"},{"id":"f","role":"freelancer"}]}'),
 ('backup/x/co/gd/cfg/staff','backup/x/co/gd/cfg','{"list":[{"id":"a","pin":"9999"}]}');
\i setup-cfg-lock.sql
\i setup-pin.sql
\i setup-pin.sql
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
select ck('no plain PIN left', not exists(select 1 from docs where data::text ~ '"pin": "[0-9]'));
select ck('5 moved', (select count(*) = 5 from staff_pins));
select ck('person with no PIN stays without', (select data->'list'->2 ? 'pin' = false from docs where path='co/ccf/cfg/team'));
create function login(e text, s text) returns void language sql as $$ select set_config('t.jwt', jsonb_build_object('sub','00000000-0000-0000-0000-000000000001','role','authenticated','email',e,'session_id',s)::text, false) $$;
select login('studio@x','s1');
set role authenticated;
select ck('hashes not readable', not has_table_privilege('staff_pins','select') and not has_table_privilege('pin_sessions','select'));
select ck('right PIN', pin_check('gd','a','2222',true) = '{"ok":true,"must_change":true}');
select ck('blank PIN', (pin_check('gd','a','')->>'error') = 'wrong');
select ck('mark is not a PIN', (pin_check('gd','a','checked-on-server')->>'error') = 'wrong');
select ck('switched off person', (pin_check('gd','off','3333')->>'error') = 'none');
select ck('unknown company', (pin_check('zz','a','2222')->>'error') = 'none');
select ck('staff cannot reset others', (pin_set('gd','owner',null,'7777')->>'error') = 'not allowed');
select ck('old PIN needed', (pin_set('gd','a','0000','7777')->>'error') = 'wrong');
select ck('same PIN refused', (pin_set('gd','a','2222','2222')->>'error') = 'same');
select ck('format', (pin_set('gd','a','2222','12')->>'error') = 'format');
select ck('change own', (pin_set('gd','a','2222','7777')->>'ok')::boolean);
select ck('new PIN works, no forced change', pin_check('gd','a','7777') = '{"ok":true,"must_change":false}');
select ck('old PIN dead', (pin_check('gd','a','2222')->>'error') = 'wrong');
select pin_check('gd','a','x'),pin_check('gd','a','x'),pin_check('gd','a','x'),pin_check('gd','a','x');
select ck('locked after 5', (pin_check('gd','a','7777')->>'error') = 'locked');
select ck('owner before change cannot reset', (pin_check('gd','owner','1111',true)->>'ok')::boolean and (pin_set('gd','a',null,'8888')->>'error') = 'not allowed');
select ck('owner changes own', (pin_set('gd','owner','1111','6666')->>'ok')::boolean);
select ck('owner resets and unlocks', (pin_set('gd','a',null,'8888')->>'ok')::boolean and pin_check('gd','a','8888') = '{"ok":true,"must_change":true}');
select pin_end();
select ck('after switch user no reset', (pin_set('gd','a',null,'9999')->>'error') = 'not allowed');
-- saves from the app: PINs typed into the list by an old app never land, list edits still do
update docs set data = jsonb_set(data,'{list,1,pin}','"1234"') || '{"x":1}', base_ver = updated_at where path='co/gd/cfg/staff';
select ck('old app cannot write a PIN', (select data->'list'->1->>'pin' = 'checked-on-server' and data ? 'x' from docs where path='co/gd/cfg/staff'));
insert into docs(path,coll,data) values('backup/y/co/ccf/cfg/team','b','{"list":[{"id":"q","pin":"1"}]}');
select ck('backup copy is blanked too', (select data->'list'->0->>'pin' = 'checked-on-server' from docs where path like 'backup/y%'));
update docs set data = jsonb_set(data,'{list,1,role}','"owner"'), base_ver = updated_at where path='co/gd/cfg/staff';
select ck('making yourself owner in the list gives no reset right', (pin_check('gd','a','8888',true)->>'ok')::boolean and (pin_set('gd','owner',null,'9999')->>'error') = 'not allowed');
select login('crew@x','s2');
select ck('crew own PIN only', (pin_check('ccf','c1','4444')->>'ok')::boolean and (pin_check('ccf','c2','5555')->>'error') = 'not allowed' and (pin_check('gd','a','8888')->>'error') = 'not allowed');
select login('vasanthan@msn.com','s3');
select ck('owner email can reset', (pin_set('ccf','c2',null,'1212')->>'ok')::boolean);
reset role; set role anon;
do $$ begin perform pin_check('gd','a','8888'); raise exception 'FAILED: anon could call'; exception when insufficient_privilege then raise notice 'ok: signed-out devices refused'; end $$;
reset role;
select ck('counter program', counter_pin_ok('key','a','8888') and not counter_pin_ok('key','a','0000'));
