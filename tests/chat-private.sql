-- Throwaway-database test for setup-chat-private.sql (made-up people and PINs). Run: tests/chat-private.sh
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
 ('co/gd/cfg/staff','co/gd/cfg','{"list":[{"id":"owner","name":"Boss","role":"owner","pin":"1111"},{"id":"a","name":"Anu","role":"counter","pin":"3333"},{"id":"b","name":"Bala","role":"studio","pin":"4444"},{"id":"m","name":"Mala","role":"accountant","pin":"2222"}]}'),
 ('co/ccf/cfg/team','co/ccf/cfg','{"list":[{"id":"c1","name":"Crew One","role":"staff","pin":"5555"}]}');
\i setup-pin.sql
\i setup-read-limits.sql
\i setup-read-speed.sql
\i setup-roster.sql
\i setup-staff-apps.sql
\i setup-money-log.sql
\i setup-staff-link.sql
alter table docs enable row level security;
update staff_pins set must_change = false;
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function fails(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when insufficient_privilege then return true; end $$;
create function dt(p text) returns jsonb language sql security definer as $$ select data from public.docs where path = p $$;
-- sign in on a studio computer
create function who(c text, i text) returns void language plpgsql security definer as $$ begin
  perform set_config('t.jwt', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated","email":"studio@x","session_id":"s1"}', false);
  delete from public.pin_sessions where session_id = 's1'; if i <> '' then insert into public.pin_sessions(session_id, co, sid) values ('s1', c, i); end if; end $$;
create function put(p text, d text default 'data:application/octet-stream;base64,QQ==') returns text language sql as $$ select format('insert into docs(path, coll, data) values (%L, %L, %L)', p, regexp_replace(p, '/[^/]+$', ''), jsonb_build_object('data', d)) $$;
create function sees() returns text language sql as $$ select coalesce(string_agg(regexp_replace(path, '^co/(gd|ccf)/', ''), ' ' order by path collate "C"), '') from docs where path ~ '/(linkfile|likes)/' $$;
insert into docs(path, coll, data) select p, regexp_replace(p, '/[^/]+$', ''), d::jsonb from (values
 ('co/ccf/chat/dm~a~b~d00001','{"ch":"dm~a~b"}'), ('co/gd/linkfile/dm~a~b~d00001','{"data":"x"}'),                 -- from a computer
 ('co/ccf/chat/dm~a~b~phone1','{"ch":"dm~a~b"}'), ('co/gd/linkfile/phone1','{"data":"x"}'),                        -- from a phone, private
 ('co/ccf/chat/all~gd~phone2','{"ch":"all~gd"}'), ('co/gd/linkfile/phone2','{"data":"x"}'), ('co/gd/linkfile/all~gd~d00002','{"data":"x"}'),
 ('co/gd/story/story01','{"by":"a"}'), ('co/gd/linkfile/story01','{"data":"x"}'), ('co/gd/linkfile/lost001','{"data":"x"}'),
 ('co/ccf/likes/dm~a~b~a','{"l":{}}'), ('co/ccf/likes/dm~a~b~b','{"l":{}}'), ('co/ccf/likes/all~gd~a','{"l":{}}'), ('co/ccf/likes/all~m','{"l":{}}')) v(p, d);
set role authenticated;
select who('gd','m'); select ck('before the rule others could open them', sees() like '%dm~a~b~d00001%' and sees() like '%likes/dm~a~b~a%');
reset role;
\i setup-chat-private.sql
\i setup-chat-private.sql
set role authenticated;
select who('gd','a'); select ck('the two people open everything of their chat', sees() = 'likes/all~gd~a likes/all~m likes/dm~a~b~a likes/dm~a~b~b linkfile/all~gd~d00002 linkfile/dm~a~b~d00001 linkfile/phone1 linkfile/phone2 linkfile/story01');
select who('gd','b'); select ck('the other side too', sees() like '%linkfile/dm~a~b~d00001 linkfile/phone1%');
select who('gd','m'); select ck('accounts: teams and stories only', sees() = 'likes/all~gd~a likes/all~m linkfile/all~gd~d00002 linkfile/phone2 linkfile/story01');
select who('ccf','c1'); select ck('someone of the other company: no private chat', sees() !~ 'dm~|phone1|lost');
select who('',''); select ck('nobody signed in with a PIN: nothing', sees() = '' and fails(put('co/ccf/likes/all~gd~a2')) and fails(put('co/gd/linkfile/all~gd~d00009')));
select who('gd','owner'); select ck('the owner opens all, also a file left behind', sees() like '%linkfile/lost001%' and sees() like '%dm~a~b~b%');
select ck('the owner likes as vasanth', not fails(put('co/ccf/likes/dm~a~vasanth~vasanth')));
select who('gd','a');
select ck('sends a document in the own chats', not fails(put('co/gd/linkfile/dm~a~b~d00003')) and not fails(put('co/gd/linkfile/all~gd~d00004')) and not fails(put('co/ccf/linkfile/job~j1~d00005')));
select ck('not into a chat of others, not under a plain id, not another form', fails(put('co/gd/linkfile/dm~b~m~d00006')) and fails(put('co/gd/linkfile/plain007')) and fails(put('co/gd/linkfile/dm~a~b~d00008', 'data:text/html;base64,QQ==')));
select ck('likes for oneself, not for others or in a chat of others', not fails(put('co/ccf/likes/dm~a~m~a')) and fails(put('co/ccf/likes/dm~a~m~m')) and fails(put('co/ccf/likes/dm~b~m~a')) and fails(put('co/ccf/likes/all~gd~b')));
select ck('saving again as the app does (add or change)', not fails($$insert into docs(path, coll, data) values ('co/ccf/likes/dm~a~b~a','co/ccf/likes','{"l":{"x":1}}') on conflict (path) do update set data = excluded.data$$) and dt('co/ccf/likes/dm~a~b~a') = '{"l":{"x":1}}');
select ck('not over the likes of somebody else', fails($$insert into docs(path, coll, data) values ('co/ccf/likes/dm~a~b~b','co/ccf/likes','{}') on conflict (path) do update set data = excluded.data$$));
update docs set data = '{}' where path in ('co/ccf/likes/dm~a~b~b','co/gd/linkfile/dm~a~b~d00001'); delete from docs where path in ('co/ccf/likes/dm~a~b~b','co/gd/linkfile/dm~a~b~d00001','co/ccf/likes/all~m');
select ck('nor change or remove them, nor a file', dt('co/ccf/likes/dm~a~b~b') = '{"l":{}}' and dt('co/gd/linkfile/dm~a~b~d00001') = '{"data":"x"}' and dt('co/ccf/likes/all~m') is not null);
select ck('all other records as before', (select count(*) > 0 from docs where path like 'co/ccf/chat/all~gd%') and not fails(put('co/gd/orders/o9')));
-- the phone reads and removes a document with the new name without any change
reset role; insert into link_codes values (_sl_hash('code|12345678'), 'gd', 'b', now() + interval '1 hour');
select staff_link(null, 'join', '{"code":"1234 5678"}')->>'token' tok \gset
update docs set data = jsonb_build_object('ch','dm~a~b','from','a','text','x','ts',_sl_iso(now()),'file',jsonb_build_object('name','A.pdf','size',1,'doc','dm~a~b~d00001')) where path = 'co/ccf/chat/dm~a~b~d00001';
select staff_link(:'tok','pin','{"pin":"4444"}') p \gset
select ck('a phone opens a document with the new name, without any change to the staff link', staff_link(:'tok','media','{"kind":"chat","mid":"dm~a~b~d00001"}')::text like '%"x"%');
update docs set updated_at = now() - interval '3 days' where path in ('co/gd/linkfile/dm~a~b~d00001','co/gd/linkfile/lost001');
select ck('a phone sends a file', staff_link(:'tok','say','{"id":"phone5","ch":"dm~a~b","text":"","file":{"name":"b.txt","data":"data:application/octet-stream;base64,QQ=="}}') @> '{"ok":true}');
select ck('its cleaning keeps a document that has its message', dt('co/gd/linkfile/dm~a~b~d00001') is not null and dt('co/gd/linkfile/lost001') is null);
set role authenticated; select who('gd','a'); select ck('the file from the phone opens for the other person', sees() like '%linkfile/phone5%'); select who('gd','m'); select ck('and for nobody else', sees() not like '%phone5%'); reset role;
update docs set data = data || '{"from":"b"}' where path = 'co/ccf/chat/dm~a~b~d00001';
select ck('a phone deletes the message with its document', staff_link(:'tok','unsay','{"id":"del001","mid":"dm~a~b~d00001"}') @> '{"ok":true}' and dt('co/gd/linkfile/dm~a~b~d00001') is null);
