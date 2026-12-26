-- Throwaway-database test for setup-feedback-wa.sql (made-up people, 077 000 numbers). Run: tests/feedback-wa.sh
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
create table storage.buckets(id text primary key, name text, public boolean); alter role service_role bypassrls; grant usage on schema public to service_role;
create function office_who() returns jsonb language sql stable as $$ select null::jsonb $$;   -- the studio's sign-in is tested in tests/whatsapp.sql
\i setup-whatsapp.sql
\i setup-feedback-alert.sql
\i setup-feedback-wa.sql
\i setup-feedback-wa.sql
insert into docs(path, coll, data) select 'co/gd/' || c || '/' || i, 'co/gd/' || c, d from (values
 ('orders','fbo1aaaa','{"no":"GD-0001","name":"Nila","phone":"077 000 0001","by":"a","deliveredTs":"2026-12-26T09:00:00Z"}'::jsonb), ('orders','fbo2aaaa','{"no":"GD-0002","name":"Kumar","phone":"011 250 0000"}'), ('orders','fbo3aaaa','{"no":"GD-0003","name":"Ravi","phone":"077 000 0003"}'),
 ('feedback','fbo1aaaa',jsonb_build_object('no','GD-0001','stars',3,'ts',_sl_iso(now()))), ('feedback','fbo2aaaa',jsonb_build_object('no','GD-0002','stars',5,'ts',_sl_iso(now()))), ('feedback','fbo3aaaa',jsonb_build_object('no','GD-0003','stars',5,'ts',_sl_iso(now())))) v(c, i, d);
select ck('numbers as in core.mjs', _fbwa_num('077 000 0001') = '94770000001' and _fbwa_num('770000001') = '94770000001' and _fbwa_num('+94 77 000 0001') = '94770000001' and _fbwa_num('011 250 0000') is null and _fbwa_num('+44 7700 900001') = '447700900001' and _fbwa_num('0044 7700 900001') = '447700900001' and _fbwa_num('12345') is null and _fbwa_num('') is null and _fbwa_num(null) is null);
-- three phones: the owner, a member of staff, the crew of the other company
create function phone(w text, c text, s text) returns void language plpgsql as $$ declare r jsonb; begin insert into link_codes values (_sl_hash('code|12345678'), c, s, now() + interval '1 hour'); r := staff_link(null, 'join', '{"code":"1234 5678"}'); insert into tk values (w, r->>'token'); end $$;
select phone('own','gd','owner'), phone('anu','gd','a'), phone('crew','ccf','c1');
create function fw(w text, act text, a jsonb default '{}') returns jsonb language sql as $$ select feedback_wa((select tok from tk where who = w), act, a) $$;
create function may(w text, fb text) returns jsonb language sql as $$ select feedback_wa_may((select tok from tk where who = w), fb) $$;
select ck('no PIN yet: nothing', fw('own','list')->>'error' = 'pin' and may('own','fbo1aaaa') is null);
select sl('own','pin','{"pin":"1111"}'), sl('anu','pin','{"pin":"3333"}'), sl('crew','pin','{"pin":"5555"}');
select ck('staff, crew and strangers get nothing', fw('anu','get','{"fb":"fbo1aaaa"}')->>'error' = 'who' and fw('crew','list')->>'error' = 'who' and fw('none','list')->>'error' = 'phone' and feedback_wa(null,'list')->>'error' = 'phone' and may('anu','fbo1aaaa') is null and may('crew','fbo1aaaa') is null and may('none','fbo1aaaa') is null);
select ck('a customer nobody wrote to yet', (select r->>'can' = 'true' and r->>'open' = 'false' and r->'rows' = '[]' and r->>'first' is null from fw('own','get','{"fb":"fbo1aaaa"}') r));
select ck('a landline has no chat', fw('own','get','{"fb":"fbo2aaaa"}')->>'can' = 'false' and may('own','fbo2aaaa') is null); select ck('an unknown feedback', fw('own','get','{"fb":"nope"}')->>'error' = 'gone' and may('own','nope') is null and fw('own','x')->>'error' = 'act');
select ck('what the server function needs', (select r->>'to' = '94770000001' and r->>'sid' = 'owner' and r->'r'->>'no' = 'GD-0001' and r->>'open' = 'false' from may('own','fbo1aaaa') r));
create temp table m1 as select wa_server('new','{"phone":"94770000001","body":"Hello","sid":"owner","ref":"feedback:fbo1aaaa:first","name":"Nila"}') r; select wa_server('sent', jsonb_build_object('id', (select r->>'id' from m1), 'wid', 'w1'));
select ck('written: it stands in the chat', (select r->'rows'->0->>'body' = 'Hello' and r->>'first' = 'sent' from fw('own','get','{"fb":"fbo1aaaa"}') r));
-- the phone rings only for an answer
insert into link_push(phone, endpoint, p256dh, auth) select id, 'https://push.example/' || id, 'k', 'a' from link_phones where sid = 'owner'; delete from link_alert;
select wa_server('in', jsonb_build_object('wid','i1','phone','94770000001','name','Nila','kind','text','body','I waited 40 minutes','ts', extract(epoch from now())::bigint));
select ck('an answer rings, for the owner only, without words', (select count(*) = 1 and bool_and(k = 'fbreply' and ch = 'fbo1aaaa' and co = 'gd' and who is null) from link_alert)); select ck('taken by the owner''s phone only', (select jsonb_array_length(l) = 1 and l->0->>'k' = 'fbreply' and l::text !~ 'Nila|waited' from staff_alert('take') l));
select ck('new in the list', (select r->'list'->'fbo1aaaa'->>'n' = '1' and r->'list'->'fbo1aaaa'->>'text' = 'I waited 40 minutes' and not r->'list' ? 'fbo3aaaa' from fw('own','list') r)); select ck('open for 24 hours', fw('own','get','{"fb":"fbo1aaaa"}')->>'open' = 'true' and may('own','fbo1aaaa')->>'open' = 'true'); select ck('read after opening', fw('own','list')->'list' = '{}');
select ck('the same message again: no second one, no ring', (wa_server('in', jsonb_build_object('wid','i1','phone','94770000001','kind','text','body','x','ts', extract(epoch from now())::bigint))->>'id') is null and (select count(*) = 1 from link_alert));
select wa_server('in', jsonb_build_object('wid','i2','phone','94770000003','name','Ravi','kind','text','body','price?','ts', extract(epoch from now())::bigint)); select ck('a customer we did not write to about feedback does not ring here', (select count(*) = 1 from link_alert) and fw('own','list')->'list' = '{}');
update wa_chat set last_in = now() - interval '25 hours' where phone = '94770000001'; select ck('closed after 24 hours', fw('own','get','{"fb":"fbo1aaaa"}')->>'open' = 'false');
alter table link_alert rename to link_alert_x; select wa_server('in', jsonb_build_object('wid','i3','phone','94770000001','kind','text','body','still kept','ts', extract(epoch from now())::bigint)); alter table link_alert_x rename to link_alert; select ck('a fault in the alert never loses a message', exists (select 1 from wa_msg where wid = 'i3'));
-- which doors are open from outside
set role anon; select ck('the phone''s door is open, the others are not', feedback_wa('zz','list')->>'error' = 'phone' and fails($$select feedback_wa_may('zz','x')$$) and fails($$select _fbwa_who('zz')$$) and fails($$select * from wa_msg$$)); reset role;
set role authenticated; select ck('a studio computer has no door here', fails($$select feedback_wa('zz','list')$$) and fails($$select feedback_wa_may('zz','x')$$)); reset role; set role service_role; select ck('the server function may ask', feedback_wa_may('zz','x') is null); reset role;
update link_phones set pin_at = now() - interval '19 hours' where sid = 'owner'; select ck('after 18 hours the PIN is asked again', fw('own','list')->>'error' = 'pin' and may('own','fbo1aaaa') is null);
