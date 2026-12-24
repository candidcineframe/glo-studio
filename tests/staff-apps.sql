-- Throwaway-database test for setup-staff-apps.sql (made-up people and PINs). Run: tests/staff-apps.sh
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
create function n(p text) returns bigint language sql security definer as $$ select count(*) from public.docs where path like p $$;
create function day0() returns timestamptz language sql stable as $$ select date_trunc('day', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo' $$;

set role anon;
select ck('no sign-in: no names, no clock', fails('select * from staff_names()') and fails('select staff_clock()'));
reset role; set role authenticated;
select ses('s1');
select ck('nobody typed a PIN', staff_clock('aaaaaaaaaa01','in')->>'error' = 'login');
select ck('names only, working people with a PIN', (select string_agg(co||':'||id, ',') from staff_names()) = 'gd:owner,gd:a,gd:b,gd:m,ccf:c1');
select ck('helpers are not reachable', fails($$select _clock_taps('gd','a','2026-01-01')$$));
select pin_check('gd','b','4444',true);
select ck('not before the new PIN is chosen', staff_clock('aaaaaaaaaa01','in')->>'error' = 'login');
select pin_check('gd','a','3333',true);
select ck('reading changes nothing', staff_clock() @> '{"ok":true,"co":"gd","id":"a","done":false,"taps":[],"last":null}' and n('co/gd/att/%') = 0);
select ck('lunch before clock in is refused', staff_clock('aaaaaaaaaa02','lunch')->>'error' = 'state');
select ck('wrong type and id', staff_clock('aaaaaaaaaa02','sleep')->>'error' = 'type' and staff_clock('A-1','in')->>'error' = 'id' and staff_clock(null,'in')->>'error' = 'id');
select ck('first sign-in clocks in', staff_clock('aaaaaaaaaa03','auto',now(),'photoapp') @> '{"ok":true,"done":true,"last":"in"}');
select ck('saved like the Management app does', (select data @> '{"sid":"a","type":"in","by":"a","auto":true,"src":"photoapp"}' and data ? 'srvTs' from docs where path = 'co/gd/att/aaaaaaaaaa03'));
select ck('sent again', staff_clock('aaaaaaaaaa03','auto',now(),'photoapp') @> '{"ok":true,"done":false,"last":"in"}');
select ck('clock in from another app does nothing', staff_clock('bbbbbbbbbb03','auto',now(),'aistudio') @> '{"ok":true,"done":false}' and staff_clock('bbbbbbbbbb04','in') @> '{"done":false}' and n('co/gd/att/%') = 1);
reset role; update docs set data = data || jsonb_build_object('ts', to_char(greatest(day0(), now() - interval '2 hours') at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) where path = 'co/gd/att/aaaaaaaaaa03';
insert into docs(path,coll,data) values ('co/gd/attvoid/cccccccccc01','co/gd/attvoid','{"sid":"a"}');
set role authenticated; select ses('s1');
select ck('a tap the owner removed does not come back', staff_clock('cccccccccc01','lunch') @> '{"ok":true,"done":false,"last":"in"}');
select ck('lunch', staff_clock('aaaaaaaaaa04','lunch') @> '{"done":true,"last":"lunch"}');
select pg_sleep(0.01);
select ck('no going home from lunch', staff_clock('aaaaaaaaaa05','out')->>'error' = 'state');
select ck('back', staff_clock('aaaaaaaaaa06','back') @> '{"done":true,"last":"back"}');
select pg_sleep(0.01);
select ck('clock set ahead: server time', (staff_clock('aaaaaaaaaa07','brk',now() + interval '5 hours')->'taps'->-1->>'ts')::timestamptz <= now());
select pg_sleep(0.01);
select staff_clock('aaaaaaaaaa08','brkback'); select pg_sleep(0.01);
select ck('going home', staff_clock('aaaaaaaaaa09','out') @> '{"done":true,"last":"out"}');
select pg_sleep(0.01);
select ck('signing in again after going home does not clock in', staff_clock('aaaaaaaaaa10','auto') @> '{"ok":true,"done":false,"last":"out"}');
select ck('6 taps, no extra', jsonb_array_length(staff_clock()->'taps') = 6);

-- offline taps, yesterday
select ck('offline clock in keeps its time', staff_clock('dddddddddd01','in',day0() - interval '15 hours') @> '{"done":true,"last":"in"}');
select ck('it is flagged', (select data ? 'clockOff' from docs where path = 'co/gd/att/dddddddddd01'));
select ck('an earlier one from another app also counts', staff_clock('dddddddddd02','in',day0() - interval '15 hours 10 minutes') @> '{"done":true}');
select ck('offline going home', staff_clock('dddddddddd03','out',day0() - interval '5 hours') @> '{"done":true,"last":"out"}');
select ck('sent again', staff_clock('dddddddddd03','out',day0() - interval '5 hours') @> '{"done":false,"last":"out"}');
select ck('too old', staff_clock('dddddddddd04','in',now() - interval '4 days')->>'error' = 'old');

-- owner and accounts are not clocked in by signing in
select pin_check('gd','m','6666',true);
select ck('accounts', staff_clock('eeeeeeeeee01','auto') @> '{"ok":true,"done":false,"taps":[]}');
select pin_check('gd','owner','1111',true);
select ck('owner', staff_clock('eeeeeeeeee02','auto') @> '{"ok":true,"done":false,"taps":[]}');

-- Candid Cine Frame
select pin_check('ccf','c1','5555',true);
select ck('CCF clock in', staff_clock('ffffffffff01','auto',now(),'aistudio') @> '{"ok":true,"co":"ccf","done":true,"last":"in"}');
select pg_sleep(0.01);
select ck('CCF lunch', staff_clock('ffffffffff02','lunch') @> '{"done":true,"last":"lunch"}');
select ck('CCF sent again', staff_clock('ffffffffff02','lunch') @> '{"done":false}');
select ck('CCF day record like the Management app', (select data ? 'in' and data->>'sid' = 'c1' and data->'ev'->0->>'t' = 'in' and jsonb_array_length(data->'ev') = 2 from docs where path like 'co/ccf/presence/c1~%'));
select ck('nothing went to GLO attendance', n('co/gd/att/ffff%') = 0);
select pin_end();
select ck('after log out', staff_clock('ffffffffff03','back')->>'error' = 'login');
select pin_check('gd','a','3333',true);
reset role; update pin_sessions set at = now() - interval '19 hours'; set role authenticated;
select ck('an old sign-in does not count', staff_clock()->>'error' = 'login');
select ses('s2','crew@x');
select ck('crew phones cannot use it', staff_clock()->>'error' = 'login' and (select count(*) = 0 from staff_names()));
