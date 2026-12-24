-- Throwaway-database test for setup-counter-duty.sql (made-up people and PINs). Run: tests/counter-duty.sh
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
 ('co/gd/cfg/staff','co/gd/cfg','{"list":[{"id":"owner","name":"Boss","role":"owner","pin":"1111"},{"id":"a","name":"Anu","role":"counter","pin":"3333","phone":"077"},{"id":"b","name":"Bala","role":"studio","pin":"4444"},{"id":"k","name":"Kala","role":"studio","skills":["counter","photo"],"pin":"7777"},{"id":"m","name":"Mala","role":"accountant","pin":"6666"},{"id":"z","name":"Left","active":false,"pin":"9999"}]}'),
 ('co/ccf/cfg/team','co/ccf/cfg','{"list":[{"id":"c1","name":"Crew One","role":"staff","pin":"5555"},{"id":"f","name":"Helper","role":"freelancer"}]}');
\i setup-pin.sql
\i setup-read-limits.sql
\i setup-staff-apps.sql
\i setup-counter-duty.sql
\i setup-counter-duty.sql
update staff_pins set must_change = false;
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function ses(n text, e text default 'studio@x') returns void language sql as $$ select set_config('t.jwt', case when n = '' then '' else jsonb_build_object('sub','00000000-0000-0000-0000-000000000001','role','authenticated','email',e,'session_id',n)::text end, false) $$;
create function fails(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
create function n(p text) returns bigint language sql security definer as $$ select count(*) from public.docs where path like p $$;
create function day0() returns timestamptz language sql stable as $$ select date_trunc('day', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo' $$;

insert into docs(path, coll, data) values ('co/gd/cfg/settings', 'co/gd/cfg', '{"counterOrder":["a"]}');
create function tap(who text, typ text) returns void language sql security definer as $$ select pg_sleep(0.01); insert into public.docs(path, coll, data) values ('co/gd/att/'||replace(gen_random_uuid()::text,'-',''), 'co/gd/att',
  jsonb_build_object('sid', who, 'type', typ, 'ts', to_char(clock_timestamp() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))) $$;
create function now_() returns text language sql security definer as $$ select public._counter_now() $$;
create function put(p text, d jsonb) returns void language sql as $$ insert into public.docs(path, coll, data) values (p, 'co/gd/live', d) on conflict (path) do update set data = excluded.data $$;
create function log_() returns text language sql security definer as $$ select string_agg(coalesce(holder,'-')||':'||why||coalesce(':'||by,''), ' ' order by id) from public.counter_log $$;
grant execute on all functions in schema public to authenticated;
revoke all on function _counter_now(), _counter_order(), _at_work(text) from authenticated;
-- the shortened clock trigger gives now() to every tap of one transaction, so the taps here keep their own time
drop trigger docs_att_server_time on docs;

select ck('order: Settings first, then the counter skill', (select string_agg(sid, ',' order by n) from _counter_order()) = 'a,k');
set role anon;
select ck('no sign-in: nothing', fails($$select counter_hand('a')$$) and fails($$select * from counter_history('2026-01-01')$$));
reset role; set role authenticated; select ses('s1');
select ck('nobody typed a PIN', counter_hand('a')->>'error' = 'login');
select ck('the log and the rule are not reachable', fails('select * from counter_log') and fails('select _counter_now()'));
select pin_check('gd','a','3333',true);
select ck('off until Vasanth switches it on', counter_hand('a')->>'error' = 'off');
reset role; update docs set data = data || '{"handOver":true}' where path = 'co/gd/cfg/settings'; set role authenticated;
select tap('a','in');
select ck('first in the order who is clocked in', now_() = 'a');
select ck('not to someone who is not here', counter_hand('b')->>'error' = 'away');
select tap('b','in'); select tap('k','in');
select ck('not to accounts, the owner or a stranger', counter_hand('m')->>'error' = 'person' and counter_hand('owner')->>'error' = 'person' and counter_hand('x')->>'error' = 'person' and counter_hand('z')->>'error' = 'person');
select ck('handed to the photographer', counter_hand('b', 5200, 5000) @> '{"ok":true,"holder":"b"}' and now_() = 'b');
select ck('saved for the apps', (select data @> '{"to":"b","by":"a","from":"a"}' from docs where path = 'co/gd/live/duty'));
select ck('cannot be written by hand', fails($$select put('co/gd/live/duty', '{"to":"k"}')$$) and fails($$delete from docs where path = 'co/gd/live/duty'$$) and fails($$update docs set data = '{}' where path = 'co/gd/live/duty'$$));
select ck('other live records still save', not fails($$select put('co/gd/live/other', '{}')$$));
select ck('she cannot give away what she no longer has', counter_hand('k')->>'error' = 'not yours');
select pin_check('gd','k','7777',true);
select ck('counter staff may take it', counter_hand('k')->>'holder' = 'k');
select pin_check('gd','b','4444',true);
select ck('a photographer may not just take it', counter_hand('b')->>'error' = 'not yours');
select pin_check('gd','a','3333',true);
select ck('taken back', counter_hand('a')->>'holder' = 'a');
select counter_hand('b');
select tap('b','lunch');
select ck('ends at lunch: the usual order again', now_() = 'a');
select tap('b','back');
select ck('and does not come back by itself', now_() = 'a');
select counter_hand('b'); select tap('a','out');
select ck('stays while the counter person is away', now_() = 'b');
select put('co/gd/live/counter', '{"ownerHold":true}');
select ck('the owner comes first', now_() = 'owner');
select ck('nobody takes it from the owner', counter_hand('a')->>'error' = 'away' and now_() = 'owner');
select pin_check('gd','owner','1111',true);
select ck('the owner gives it to anyone', counter_hand('k')->>'holder' = 'k');
select tap('k','out'); select tap('b','out');
select ck('nobody here: nobody has it', now_() is null);
select ck('every change is in the log: '||log_(), log_() = 'a:clock b:handed:a k:taken:k a:taken:a b:handed:a a:clock b:handed:a owner:owner k:handed:owner -:clock');
select ck('with the cash that was counted', (select count(*) = 1 from counter_history(to_char(now() at time zone 'Asia/Colombo', 'YYYY-MM-DD')) where cash = 5200 and expected = 5000 and holder = 'b'));
select ck('another day is empty', not exists (select 1 from counter_history('2020-01-01')) and not exists (select 1 from counter_history('x')));
select ses('s2');
select ck('no PIN: no log', not exists (select 1 from counter_history(to_char(now() at time zone 'Asia/Colombo', 'YYYY-MM-DD'))));
select ses('s3','crew@x');
select ck('CCF crew: nothing', counter_hand('a')->>'error' = 'login');
reset role;
alter table counter_log rename to counter_log_x;
select ck('a broken log never stops a clock-in', not fails($$select tap('a','in')$$));
select ck('and the tap is saved', (select count(*) from docs where path like 'co/gd/att/%' and data->>'sid' = 'a') = 3);
