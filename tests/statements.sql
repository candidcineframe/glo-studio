-- Throwaway-database test for setup-statements.sql (made-up people and files). Run: tests/statements.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema extensions; create schema storage; create extension pgcrypto schema extensions;
create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('t.jwt', true),'')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
grant usage on schema auth, public, extensions, storage to anon, authenticated;
create table docs(path text primary key, coll text, data jsonb, ts text, updated_at timestamptz default now());
create table storage.objects(bucket_id text, name text);
create table activity_log(id bigserial, ts timestamptz default now(), co text, who text, device text, action text, detail text);
create table restricted_users(email text, company text, staff_id text);
create function my_staff() returns text language sql stable security definer as $$ select staff_id from public.restricted_users where email = lower(auth.jwt()->>'email') limit 1 $$;
create function can_read(p text) returns boolean language sql stable security definer as $$ select case when public.my_staff() is null then true else p like 'co/ccf/jobs/%' or p like 'co/ccf/cfg/%' or p like 'co/ccf/pay/' || public.my_staff() || '/%' or (p like 'co/ccf/chat/dm~%' and p like '%~' || public.my_staff() || '~%') end $$;
create function can_write(p text) returns boolean language sql stable security definer as $$ select case when public.my_staff() is null then true else p like 'co/ccf/jobs/%' or (p like 'co/ccf/chat/dm~%' and p like '%~' || public.my_staff() || '~%') end $$;
create function _counter_ok(k text) returns boolean language sql as $$ select k = 'key' $$;
create function counter_pin_ok(k text, staff_id text, pin text) returns boolean language sql as $$ select false $$;
alter table docs enable row level security; alter table storage.objects enable row level security;
grant select, insert, update, delete on docs to authenticated; grant select on storage.objects to authenticated;
insert into restricted_users values ('crew@x','ccf','c1');
insert into docs(path, coll, data) values
 ('co/gd/cfg/staff','co/gd/cfg','{"list":[{"id":"owner","name":"Owner","role":"owner","pin":"1111"},{"id":"acc","name":"Anusha","role":"accountant","pin":"2222"},{"id":"a","name":"Nila","role":"counter","pin":"3333"}]}'),
 ('co/ccf/cfg/team','co/ccf/cfg','{"list":[{"id":"c1","name":"Arun","role":"staff","pin":"5555"}]}'),
 ('co/gd/owner/x','co/gd/owner','{"t":"line"}'),('co/gd/bank/b','co/gd/bank','{}');
insert into storage.objects values ('files','gd/2026-12/bill.pdf'),('files','owner/2026-12/mine.pdf'),('gallery','owner/not-this-bucket.jpg');
create policy "gallery" on storage.objects for select to authenticated using (bucket_id = 'gallery');
\i setup-cfg-lock.sql
\i setup-pin.sql
\i setup-read-limits.sql
\i setup-office-google.sql
\i setup-statements.sql
\i setup-statements.sql
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function login(e text, s text) returns void language sql as $$ select set_config('t.jwt', jsonb_build_object('sub','00000000-0000-0000-0000-000000000001','role','authenticated','email',e,'session_id',s)::text, false) $$;
create function typed(s text, i text, ago interval default '0') returns void language sql security definer as $$ delete from pin_sessions where session_id = s; insert into pin_sessions(session_id, co, sid, at) values (s, 'gd', i, now() - ago) $$;
create function shut(t text) returns boolean language plpgsql as $$ begin execute format('select 1 from public.%I limit 1', t); return false; exception when insufficient_privilege then return true; end $$;
create function files() returns text language sql as $$ select coalesce(string_agg(name, ' ' order by name), '') from storage.objects where bucket_id = 'files' $$;
grant execute on all functions in schema public to authenticated; revoke execute on function typed(text,text,interval) from authenticated;
revoke execute on function stmt_who() from public, anon; grant execute on function shut(text) to anon;
update staff_pins set must_change = false;

select login('studio@x','s1'); set role authenticated;
select ck('no PIN: nobody', stmt_who() is null);
select ck('passwords and log closed to the app', shut('stmt_acct') and shut('stmt_log'));
select ck('no PIN: not the owner''s file', files() !~ 'owner/');
reset role; select typed('s1','owner'); set role authenticated;
select ck('owner after the PIN', (stmt_who()->>'owner')::boolean and stmt_who()->>'level' = 'owner');
select ck('owner opens the own file and record', files() ~ 'owner/' and files() ~ 'gd/' and (select count(*) from docs where path like 'co/gd/owner/%') = 1);
select ck('also for the owner the passwords stay closed', shut('stmt_acct'));
reset role; select typed('s1','acc'); set role authenticated;
select ck('accounts: level manager, not owner', stmt_who()->>'level' = 'manager' and not (stmt_who()->>'owner')::boolean);
select ck('accounts: company files yes, the owner''s file and records no', files() = 'gd/2026-12/bill.pdf' and (select count(*) from docs where path like 'co/gd/owner/%') = 0 and (select count(*) from docs where path like 'co/gd/bank/%') = 1);
select ck('other buckets are as before', (select count(*) from storage.objects where bucket_id = 'gallery') = 1);
reset role; select typed('s1','a'); set role authenticated;
select ck('counter: level staff', stmt_who()->>'level' = 'staff'); select ck('counter: no file of the owner', files() !~ 'owner/');
reset role; select typed('s1','owner','19 hours'); set role authenticated;
select ck('PIN typed 19 hours ago: nobody', stmt_who() is null);
reset role; select login('crew@x','s2'); set role authenticated;
select ck('crew with their own sign-in: nobody, no files', stmt_who() is null and files() = '');
reset role; set role anon; select ck('closed without sign-in', shut('stmt_acct') and shut('stmt_log'));
do $$ begin perform stmt_who(); raise exception 'FAILED: anon may ask'; exception when insufficient_privilege then raise notice 'ok: not signed in: may not ask'; end $$;
reset role; set role service_role;
insert into stmt_acct(id,label,last4,kind,co,keys) values ('00000000-0000-0000-0000-00000000000a','x','1234','card','me','["a.b"]'); insert into stmt_log(sid,act) values ('owner','added');
reset role; select ck('the server may write', (select count(*) from stmt_acct) = 1);
