-- Throwaway-database test for setup-log-owner.sql (made-up people and records). Run: tests/log-owner.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role;
create schema auth; create schema extensions; create schema storage; create extension pgcrypto schema extensions;
create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('t.jwt', true),'')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
grant usage on schema auth, public, extensions, storage to anon, authenticated;
create table docs(path text primary key, coll text, data jsonb, ts text, updated_at timestamptz default now(), base_ver timestamptz);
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
insert into docs(path, coll, data)
select p, regexp_replace(p,'/[^/]+$',''), d::jsonb from (values
 ('co/gd/cfg/staff','{"list":[{"id":"owner","role":"owner","pin":"1111"},{"id":"acc","role":"accountant","pin":"2222"},{"id":"a","role":"counter","pin":"3333"}]}'),
 ('co/ccf/cfg/team','{"list":[]}'),
 ('co/gd/expenses/open1','{"amt":500,"sup":"s1","status":"unpaid","date":"2026-12-01","invNo":"7"}'),
 ('co/gd/expenses/paid1','{"amt":900,"sup":"s1","status":"paid","date":"2026-12-02","payId":"p1","from":"Bank","note":""}'),
 ('co/gd/expenses/cash1','{"amt":300,"sup":"","status":"paid","date":"2026-12-02","from":"Cash drawer"}'),
 ('co/gd/expenses/bk1','{"amt":100,"sup":"s1","status":"paid","date":"2026-12-02","bankLine":"b1"}'),
 ('co/gd/bank/b1','{"amt":100,"exps":["bk1"]}'),
 ('co/gd/payments/p1','{"amt":900,"bills":["paid1"],"ref":""}'),('co/gd/payments/p2','{"amt":50,"bills":[]}'),
 ('co/gd/orders/o1','{"no":"GD-1","total":1000,"status":"new","pays":[]}')) v(p,d);
\i setup-cfg-lock.sql
\i setup-pin.sql
\i setup-read-limits.sql
\i setup-rec-lock.sql

create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function login(e text, s text) returns void language sql as $$ select set_config('t.jwt', jsonb_build_object('sub','00000000-0000-0000-0000-000000000001','role','authenticated','email',e,'session_id',s)::text, false) $$;
create function enter(i text, o text, n text) returns void language plpgsql as $$ begin
  if not (pin_check('gd',i,o,true)->>'ok')::boolean then raise exception 'enter %', i; end if;
  if not (pin_set('gd',i,o,n)->>'ok')::boolean then raise exception 'set %', i; end if; end $$;
-- save the way the app does (upsert of the whole record): '' or the reason it was refused
create function save(p text, d jsonb, v timestamptz default null) returns text language plpgsql as $$ begin
  insert into docs(path,coll,data,base_ver) values('co/gd/'||p, regexp_replace('co/gd/'||p,'/[^/]+$',''), d, v) on conflict (path) do update set data = excluded.data, base_ver = excluded.base_ver; return '';
exception when others then return left(sqlerrm, 8)||sqlstate; end $$;
create function rem(p text) returns text language plpgsql as $$ begin delete from docs where path = 'co/gd/'||p; return ''; exception when others then return left(sqlerrm, 8)||sqlstate; end $$;
create function cur(p text) returns jsonb language sql security definer as $$ select data from public.docs where path = 'co/gd/'||p $$;alter table activity_log enable row level security; grant select, insert, delete on activity_log to authenticated; grant usage on all sequences in schema public to authenticated;
create policy "anyone signed in writes log" on activity_log for insert to authenticated with check (length(coalesce(detail,'')) < 2000 and length(action) < 200);
create policy "owner reads log" on activity_log for select to authenticated using (lower(auth.jwt()->>'email') = 'vasanthan@msn.com');
create policy "owner clears log" on activity_log for delete to authenticated using (lower(auth.jwt()->>'email') = 'vasanthan@msn.com');
insert into activity_log(who,action,detail) values('Nila','added bill','GD-1');

select login('studio@x','s3'); set role authenticated; select enter('owner','1111','1112');
select ck('before: owner PIN on the studio login gets an empty list (the fault)', (select count(*) from activity_log where action = 'added bill') = 0);
reset role;
\i setup-log-owner.sql
\i setup-log-owner.sql
select login('studio@x','s3'); set role authenticated;
select ck('after: owner PIN on the studio login reads the log', (select count(*) from activity_log where action = 'added bill') = 1);
delete from activity_log; reset role;
select ck('but does not clear it', (select count(*) from activity_log where action = 'added bill') = 1);
select login('studio@x','s1'); set role authenticated; select enter('acc','2222','2223');
select ck('accounts read nothing', (select count(*) from activity_log where action = 'added bill') = 0);
insert into activity_log(who,action,detail) values('Accounts','added bill','GD-2');
reset role; select ck('accounts still write lines', (select count(*) from activity_log where action = 'added bill') = 2);
select login('studio@x','s2'); set role authenticated; select enter('a','3333','3334');
select ck('counter staff read nothing', (select count(*) from activity_log where action = 'added bill') = 0);
reset role; select login('studio@x','s9'); set role authenticated;
select ck('studio login without a PIN reads nothing', (select count(*) from activity_log where action = 'added bill') = 0);
reset role; select login('crew@x','s8'); set role authenticated;
select ck('crew login reads nothing', (select count(*) from activity_log where action = 'added bill') = 0);
reset role; select login('vasanthan@msn.com','s7'); set role authenticated;
select ck('the owner''s own login still reads it', (select count(*) from activity_log where action = 'added bill') = 2);
reset role; select login('studio@x','s3'); set role authenticated; select pin_end();
select ck('after Switch user the list is closed again', (select count(*) from activity_log where action = 'added bill') = 0);
