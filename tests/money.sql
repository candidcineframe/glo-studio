-- Throwaway-database test for setup-money-log.sql (made-up people and records). Run: tests/money.sh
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
\i setup-money-log.sql
\i setup-money-log.sql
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
create function cur(p text) returns jsonb language sql security definer as $$ select data from public.docs where path = 'co/gd/'||p $$;
create function lg() returns table(act text, who text, rec text, o jsonb, n jsonb) language sql security definer as $$ select act, who, rec, old, new from public.money_log order by id desc limit 1 $$;
\set lock '''GLO-LOCK42501'''
\set link '''GLO-LINK42501'''
select ck('nothing recorded before the script ran', not exists (select 1 from money_log));

select login('studio@x','s1'); set role authenticated; select enter('acc','2222','2223');
select ck('accounts change an unpaid bill', save('expenses/open1', cur('expenses/open1')||'{"amt":650}') = '');
select ck('old and new amount are kept, with who', (select act='edit' and who='manager|acc' and o='{"amt":500}' and n='{"amt":650}' from lg()));
select ck('accounts cannot read the money log', (select count(*) from money_log) = 0);
do $$ begin begin insert into money_log(coll,rec,act) values('x','x','add'); raise exception 'FAILED: writes the log'; exception when insufficient_privilege then null; end;
  begin delete from money_log; raise exception 'FAILED: clears the log'; exception when insufficient_privilege then null; end; end $$;
select ck('paid bill: amount refused', save('expenses/paid1', cur('expenses/paid1')||'{"amt":1}') = :lock);
select ck('paid bill: back to unpaid refused', save('expenses/paid1', cur('expenses/paid1')||'{"status":"unpaid"}') = :lock);
select ck('paid bill: leaving the payment out refused', save('expenses/paid1', cur('expenses/paid1')-'payId') = :lock);
select ck('paid bill: a note and a file are fine', save('expenses/paid1', cur('expenses/paid1')||'{"note":"copy added","files":[{"ref":"x"}]}') = '');
select ck('paid bill: a bank line can be added', save('expenses/paid1', cur('expenses/paid1')||'{"bankLine":"b9"}') = '');
select ck('cash bill is locked too', save('expenses/cash1', cur('expenses/cash1')||'{"amt":301}') = :lock and rem('expenses/cash1') = :lock);
select ck('accounts cannot unlock', save('expenses/cash1', cur('expenses/cash1')||'{"open":{"by":"acc"}}') = :lock);
select ck('accounts can ask to unlock', save('expenses/cash1', cur('expenses/cash1')||'{"ask":{"by":"acc"}}') = '');
select ck('linked bill cannot be deleted', rem('expenses/paid1') = :link and rem('expenses/bk1') = :link);
select ck('payment that covers bills is locked', save('payments/p1', cur('payments/p1')||'{"amt":2}') = :lock and rem('payments/p1') = :link);
select ck('its empty receipt number can be filled in', save('payments/p1', cur('payments/p1')||'{"ref":"R1"}') = '');
select ck('a payment without bills can still be taken back', rem('payments/p2') = '');
select ck('and the whole record is kept', (select act='delete' and o->>'amt'='50' from lg()));
select ck('pay an unpaid bill', save('expenses/open1', cur('expenses/open1')||'{"status":"paid","payId":"p7","from":"Bank"}') = '');
select ck('a new bill is recorded', save('expenses/new1', '{"amt":70,"status":"unpaid","note":"x"}') = '' and (select act='add' and n='{"amt":70,"status":"unpaid"}' from lg()));
select ck('and an unpaid one can be deleted', rem('expenses/new1') = '');
select ck('a new bill cannot arrive already unlocked', save('expenses/new2', '{"amt":70,"status":"paid","open":{"by":"owner"}}') = '' and not cur('expenses/new2') ? 'open');
-- an old copy of the record: told to merge first (GL409), not that it is locked
select ck('old copy asks for a merge first', right(save('expenses/paid1', '{"amt":900,"status":"unpaid"}', '2020-01-01'), 5) = 'GL409');

reset role; select login('studio@x','s2'); set role authenticated; select enter('a','3333','3334');
select ck('counter cannot change a paid bill', save('expenses/cash1', cur('expenses/cash1')||'{"amt":301}') = :lock);
select ck('counter order change is recorded', save('orders/o1', cur('orders/o1')||'{"total":800,"details":"y"}') = '' and (select who='staff|a' and o='{"total":1000}' and n='{"total":800}' from lg()));
select ck('order work steps are not', save('orders/o1', cur('orders/o1')||'{"status":"ready"}') = '' and (select n='{"total":800}' from lg()));

reset role; select login('studio@x','s3'); set role authenticated; select enter('owner','1111','1112');
select ck('owner reads the money log', (select count(*) from money_log) > 5);
select ck('owner unlocks', save('expenses/cash1', cur('expenses/cash1')||'{"open":{"by":"owner"}}') = '');
select ck('owner cannot delete a linked bill either', rem('expenses/paid1') = :link);
select ck('owner takes the payment back: bill first, then payment', rem('payments/p1') = :link and save('expenses/paid1', (cur('expenses/paid1')||'{"status":"unpaid","from":""}')-'payId'-'bankLine') = '' and rem('payments/p1') = '' and rem('expenses/paid1') = '');

reset role; select login('studio@x','s1'); set role authenticated;
select ck('accounts add a note, the bill stays open', save('expenses/cash1', cur('expenses/cash1')||'{"note":"n"}') = '' and cur('expenses/cash1') ? 'open');
select ck('accounts change it once', save('expenses/cash1', cur('expenses/cash1')||'{"amt":310}') = '' and not cur('expenses/cash1') ? 'open');
select ck('then it is locked again', save('expenses/cash1', cur('expenses/cash1')||'{"amt":311}') = :lock);
reset role; select set_config('t.jwt','',false);
update docs set data = data||'{"amt":999}' where path='co/gd/expenses/cash1';
select ck('the SQL editor is not held back, but recorded', (select who='system|' and o='{"amt":310}' from lg()));
