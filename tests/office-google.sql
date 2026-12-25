-- Throwaway-database test for setup-office-google.sql (made-up people). Run: tests/office-google.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema extensions; create extension pgcrypto schema extensions;
create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('t.jwt', true),'')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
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
 ('co/gd/cfg/staff','co/gd/cfg','{"list":[{"id":"owner","name":"Owner","role":"owner","pin":"1111"},{"id":"a","name":"Anusha","role":"accountant","pin":"2222"},{"id":"off","role":"studio","pin":"3333","active":false}]}'),
 ('co/ccf/cfg/team','co/ccf/cfg','{"list":[{"id":"c1","name":"Arun","role":"staff","pin":"4444"}]}');
\i setup-cfg-lock.sql
\i setup-pin.sql
-- the level beside the PIN, as setup-read-limits.sql keeps it
alter table staff_pins add column level text;
\i setup-office-google.sql
\i setup-office-google.sql
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function login(e text, s text) returns void language sql as $$ select set_config('t.jwt', jsonb_build_object('sub','00000000-0000-0000-0000-000000000001','role','authenticated','email',e,'session_id',s)::text, false) $$;
grant execute on function ck(text,boolean), login(text,text) to authenticated;
-- a PIN typed on a device, as pin_check() writes it
create function typed(s text, c text, i text, ago interval default '0') returns void language sql security definer as $$ delete from pin_sessions where session_id = s; insert into pin_sessions(session_id, co, sid, at) values (s, c, i, now() - ago) $$;
update staff_pins set must_change = false, level = case when co = 'gd' and sid = 'owner' then 'owner' else 'staff' end;
create function shut(t text) returns boolean language plpgsql as $$ begin execute format('select 1 from public.%I limit 1', t); return false; exception when insufficient_privilege then return true; end $$;
grant execute on function shut(text) to authenticated, anon;

select login('owner@x','s1');
set role authenticated;
select ck('device signed in, no PIN: nobody', office_who() is null);
select ck('tables closed to the app', shut('office_link') and shut('office_state') and shut('office_people') and shut('office_log') and shut('office_sent'));
reset role; select typed('s1','gd','owner'); set role authenticated;
select ck('owner after the PIN', (office_who()->>'owner')::boolean and (office_who()->>'both')::boolean and office_who()->>'sid' = 'owner');
reset role; select typed('s1','gd','a'); set role authenticated;
select ck('staff on the owner''s own device is staff', not (office_who()->>'owner')::boolean and office_who()->>'name' = 'Anusha');
reset role; select login('owner@x','s2'); set role authenticated;
select ck('another device: nobody', office_who() is null);
reset role; select typed('s2','gd','a','19 hours'); set role authenticated;
select ck('PIN typed 19 hours ago: nobody', office_who() is null);
reset role; select typed('s2','gd','a'); select ck('staff work for one company', not (office_who()->>'both')::boolean); update staff_pins set level = 'manager' where sid = 'a'; select ck('accounts work for both', (office_who()->>'both')::boolean and not (office_who()->>'owner')::boolean); update staff_pins set level = 'staff' where sid = 'a';
reset role; select typed('s2','gd','off'); set role authenticated;
select ck('switched off in the staff list: nobody', office_who() is null);
reset role; select typed('s2','gd','a'); update staff_pins set must_change = true where sid = 'a'; set role authenticated;
select ck('has to choose a new PIN first: nobody', office_who() is null);
reset role; select login('crew@x','s3'); set role authenticated;
select ck('crew with their own sign-in', office_who()->>'co' = 'ccf' and office_who()->>'sid' = 'c1' and not (office_who()->>'owner')::boolean);
reset role; select login('gone@x','s4'); set role authenticated;
select ck('crew no longer in the list: nobody', office_who() is null);
reset role; set role anon;
select ck('tables closed without sign-in', shut('office_link') and shut('office_log'));
do $$ begin perform office_who(); raise exception 'FAILED: anon may ask'; exception when insufficient_privilege then raise notice 'ok: not signed in: may not ask'; end $$;
reset role; set role service_role;
insert into office_people(co,sid,mail) values ('gd','a','a@x'); insert into office_log(co,sid,act,"to") values ('gd','a','x','y');
reset role; select ck('the server may write', (select count(*) from office_people) = 1 and (select count(*) from office_log) = 1);
insert into office_sent(co,sid,rid,st,hash,tag,first,at) values ('gd','a','r-1234567','busy','h','t',1,1);
set role service_role; update office_sent set st = 'sent', id = 'm1' where rid = 'r-1234567' and at = 1; insert into office_sent(co,sid,rid,st,hash,tag,first,at) values ('gd','a','r-1234567','busy','h','t',2,2) on conflict (co,sid,rid) do nothing;
reset role; select ck('one row per mail and person', (select count(*) = 1 and min(st) = 'sent' from office_sent));
