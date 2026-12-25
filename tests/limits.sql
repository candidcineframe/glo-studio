-- Throwaway-database test for setup-read-limits.sql (made-up people and records). Run: tests/limits.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role;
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
insert into docs(path, coll, data)
select p, regexp_replace(p,'/[^/]+$',''), d::jsonb from (values
 ('co/gd/cfg/staff','{"list":[{"id":"owner","role":"owner","pin":"1111"},{"id":"acc","role":"accountant","pin":"2222"},{"id":"a","role":"counter","pin":"3333"},{"id":"b","role":"studio","pin":"4444"}]}'),
 ('co/ccf/cfg/team','{"list":[{"id":"c1","role":"staff","pin":"5555"},{"id":"c2","role":"staff","pin":"6666"}]}'),
 ('co/gd/cfg/hr','{"list":[]}'),('co/gd/cfg/items','{"list":[]}'),
 ('co/gd/orders/o1','{}'),('co/gd/expenses/e1','{"files":[{"ref":"sb:gd/bill"}]}'),('co/gd/cash/c','{}'),('co/ccf/money/m','{}'),('co/ccf/jobs/j1','{}'),
 ('co/gd/bank/b1','{}'),('co/gd/bankstmts/s1','{"files":[{"ref":"sb:gd/stmt"}]}'),('co/gd/inbox/i1','{"files":[{"ref":"sb:gd/bill"}]}'),
 ('co/gd/payments/p1','{}'),('co/gd/payroll/2026-12','{}'),('co/gd/cheques/q','{}'),('co/gd/assets/x','{}'),('co/ccf/exp/x','{}'),('co/ccf/aus/x','{}'),
 ('co/gd/owner/x','{}'),('co/gd/ownerdocs/x','{}'),('backup/2026/co/gd/orders/o1','{}'),('co/gd/backup/x','{}'),
 ('co/gd/voice/va','{"by":"a"}'),('co/gd/voice/vn','{"by":null,"anon":true}'),('co/gd/voice/vb','{"by":"b"}'),
 ('co/gd/fines/fa','{"sid":"a"}'),('co/gd/fines/fb','{"sid":"b"}'),('co/ccf/ownerq/qa','{"by":"a"}'),('co/ccf/ownerq/qb','{"by":"b"}'),
 ('co/ccf/chat/all~gd~1','{}'),('co/ccf/chat/dm~a~vasanth~1','{}'),('co/ccf/chat/dm~acc~b~1','{}'),('co/ccf/chat/dm~c1~vasanth~a','{}'),
 ('co/ccf/pay/c1/x','{}'),('co/ccf/pay/c2/x','{}')) v(p,d);
insert into storage.objects values ('files','gd/stmt'),('files','gd/bill'),('files','gd/photo');
\i setup-cfg-lock.sql
\i setup-pin.sql
\i setup-read-limits.sql
\i setup-read-limits.sql
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function login(e text, s text) returns void language sql as $$ select set_config('t.jwt', jsonb_build_object('sub','00000000-0000-0000-0000-000000000001','role','authenticated','email',e,'session_id',s)::text, false) $$;
create function enter(c text, i text, o text, n text) returns void language plpgsql as $$ begin
  if not (pin_check(c,i,o,true)->>'ok')::boolean then raise exception 'enter % %', c, i; end if;
  perform ck(i||' sees nothing private before choosing a new PIN', pin_who() = '');
  if not (pin_set(c,i,o,n)->>'ok')::boolean then raise exception 'set % %', c, i; end if; end $$;
-- true when a save is refused by the rules
create function refused(p text, d jsonb default '{}', upsert boolean default true) returns boolean language plpgsql as $$ begin
  if upsert then insert into docs(path,coll,data) values(p, regexp_replace(p,'/[^/]+$',''), d) on conflict (path) do update set data = excluded.data;
  else insert into docs(path,coll,data) values(p, regexp_replace(p,'/[^/]+$',''), d); end if; return false;
exception when insufficient_privilege then return true; end $$;
create function seen() returns text language sql as $$ select coalesce(string_agg(path, ' ' order by path collate "C"),'') from docs where path ~ '^backup/' or path !~ '/(cfg/(staff|team|items)|orders|expenses|cash|money|jobs)' $$;
create function total() returns bigint language sql security definer as $$ select count(*) from public.docs $$;
create function shared() returns boolean language sql as $$ select count(*) = 8 from docs where path !~ '^backup' and path ~ '/(cfg/(staff|team|items)|orders|expenses|cash|money|jobs)' $$;
select ck('levels', (select string_agg(sid||'='||level, ' ' order by sid) = 'a=staff acc=manager b=staff c1=staff c2=staff owner=owner' from staff_pins));
select login('studio@x','s1'); set role authenticated;
select ck('nobody signed in: shared records only', seen() = 'co/ccf/chat/all~gd~1' and shared());
select ck('nobody signed in: private save refused', refused('co/gd/bank/z') and refused('co/ccf/chat/dm~a~vasanth~9'));
select enter('gd','a','3333','3334');
select ck('staff sees own private records only', seen() = 'co/ccf/chat/all~gd~1 co/ccf/chat/dm~a~vasanth~1 co/ccf/ownerq/qa co/gd/fines/fa co/gd/voice/va');
select ck('staff keeps shared records', shared());
select ck('staff cannot write money, salary, others'' chats', refused('co/gd/bank/b1') and refused('co/gd/payroll/2026-12') and refused('co/gd/payments/n') and refused('co/ccf/chat/dm~b~vasanth~2') and refused('co/gd/cfg/hr'));
select ck('staff writes own chat, bill, expense', not refused('co/ccf/chat/dm~a~vasanth~2') and not refused('co/gd/orders/o2') and not refused('co/gd/expenses/e2') and not refused('co/ccf/ownerq/n','{"by":"a"}'));
select ck('nameless voice note and mistake for someone else can be sent', not refused('co/gd/voice/n1','{"by":null}',false) and not refused('co/gd/fines/n1','{"sid":"b"}',false));
select ck('and not read back', not exists(select 1 from docs where path in ('co/gd/voice/n1','co/gd/fines/n1')));
do $$ declare n int; begin update docs set data='{"x":1}' where path in ('co/gd/voice/vb','co/gd/bank/b1'); get diagnostics n = row_count; perform ck('hidden records cannot be changed', n = 0);
  delete from docs where path in ('co/gd/bank/b1','co/gd/fines/fb','backup/2026/co/gd/orders/o1'); get diagnostics n = row_count; perform ck('or deleted', n = 0); end $$;
select ck('statement file hidden, bill and photo open', (select string_agg(name,' ' order by name) = 'gd/bill gd/photo' from storage.objects));
-- a staff device edits the staff list to call itself accountant or owner
update docs set data = jsonb_set(jsonb_set(data,'{list,2,role}','"accountant"'),'{list,3,role}','"owner"'), base_ver = updated_at where path='co/gd/cfg/staff';
select ck('changing your own role in the list gives nothing', pin_who() = 'staff|a' and not exists(select 1 from docs where path='co/gd/bank/b1'));
update docs set data = jsonb_set(jsonb_set(data,'{list,2,role}','"counter"'),'{list,3,role}','"studio"'), base_ver = updated_at where path='co/gd/cfg/staff';
select pin_end();
select ck('after switch user nothing private', seen() = 'co/ccf/chat/all~gd~1');
select enter('gd','acc','2222','2223');
select ck('accounts: money, salary, own chats', seen() = 'co/ccf/aus/x co/ccf/chat/all~gd~1 co/ccf/chat/dm~acc~b~1 co/ccf/exp/x co/ccf/ownerq/n co/ccf/ownerq/qa co/ccf/ownerq/qb co/ccf/pay/c1/x co/ccf/pay/c2/x co/gd/assets/x co/gd/bank/b1 co/gd/bankstmts/s1 co/gd/cfg/hr co/gd/cheques/q co/gd/fines/fa co/gd/fines/fb co/gd/fines/n1 co/gd/inbox/i1 co/gd/payments/p1 co/gd/payroll/2026-12');
select ck('accounts saves money records', not refused('co/gd/bank/b1') and not refused('co/gd/payroll/2026-12') and not refused('co/gd/fines/fb','{"sid":"b"}') and refused('co/gd/ownerdocs/x'));
select ck('accounts opens every file', (select count(*) = 3 from storage.objects));
select enter('ccf','c2','6666','6667');
select ck('CCF person on a studio device: own pay only', seen() = 'co/ccf/chat/all~gd~1 co/ccf/pay/c2/x');
select enter('gd','owner','1111','1112');
select ck('owner by PIN sees everything', (select count(*) from docs) = total() and exists(select 1 from docs where path like 'backup/%') and exists(select 1 from docs where path='co/gd/voice/vn') and exists(select 1 from docs where path='co/ccf/chat/dm~acc~b~1'));
update docs set data = jsonb_set(data,'{list,3,role}','"accountant"'), base_ver = updated_at where path='co/gd/cfg/staff';
reset role;
select ck('owner changing a role counts', (select level = 'manager' from staff_pins where sid='b'));
select login('studio@x','s2'); set role authenticated;
select ck('each device on its own', seen() = 'co/ccf/chat/all~gd~1');
select login('vasanthan@msn.com','s3');
select ck('owner email needs no PIN', pin_who() = 'owner|vasanth' and exists(select 1 from docs where path='co/gd/owner/x'));
select login('crew@x','s4');
select ck('crew home sign-in unchanged', (select string_agg(path,' ' order by path collate "C") = 'co/ccf/cfg/team co/ccf/chat/dm~c1~vasanth~a co/ccf/jobs/j1 co/ccf/pay/c1/x' from docs) and not refused('co/ccf/chat/dm~c1~vasanth~n') and refused('co/gd/orders/z'));
reset role; set role anon;
do $$ begin perform pin_who(); raise exception 'FAILED: anon could call'; exception when insufficient_privilege then raise notice 'ok: signed-out devices refused'; end $$;
reset role;
-- speed: 20,000 private messages
insert into docs(path,coll,data) select 'co/ccf/chat/dm~a~vasanth~s'||g,'co/ccf/chat','{"text":"x"}' from generate_series(1,20000) g; analyze docs;
select login('studio@x','s1'); set role authenticated;
do $$ declare t timestamptz := clock_timestamp(); n int; begin select count(*) into n from docs where coll='co/ccf/chat'; perform ck('20,000 messages read in '||round(extract(epoch from clock_timestamp()-t)*1000)||' ms', clock_timestamp()-t < interval '3 seconds'); end $$;

-- pay details: tests for setup-private-pay.sql
reset role; select set_config('t.jwt','',false); delete from docs where path like '%~s%';
update docs set data = '{"list":[{"id":"owner","role":"owner","basic":0},{"id":"acc","role":"accountant","basic":50000,"epf":true,"start":"09:00"},{"id":"a","role":"counter","basic":40000,"incFull":300},{"id":"n","role":"counter"}],"other":1}', updated_at = now() where path = 'co/gd/cfg/staff';
update docs set data = '{"list":[{"id":"c1","role":"staff","email":"crew@x","bank":{"acct":"1"}},{"id":"c2","role":"staff"}]}', updated_at = now() where path = 'co/ccf/cfg/team';
create table before_run as select path, data from docs where path in ('co/gd/cfg/staff','co/ccf/cfg/team');
\i setup-private-pay.sql
\i setup-private-pay.sql
select ck('open lists hold no pay or bank details', not exists(select 1 from docs where path in ('co/gd/cfg/staff','co/ccf/cfg/team') and data::text ~ '"(basic|incFull|epf|bank)"'));
select ck('nothing else lost', (select data->'other' = '1' and data->'list'->1->>'start' = '09:00' and jsonb_array_length(data->'list') = 4 from docs where path='co/gd/cfg/staff'));
select ck('details moved', (select data->'list' = '[{"id":"owner","basic":0},{"id":"acc","basic":50000,"epf":true},{"id":"a","basic":40000,"incFull":300}]' from docs where path='co/gd/cfg/staffpay') and (select data->'list' = '[{"id":"c1","bank":{"acct":"1"}}]' from docs where path='co/ccf/cfg/teambank'));
create function cansee() returns text language sql as $$ select coalesce(string_agg(path,' ' order by path collate "C"),'') from docs where path in ('co/gd/cfg/staffpay','co/ccf/cfg/teambank') $$;
select login('studio@x','s1'); set role authenticated;
select pin_check('gd','a','3334',true);
select ck('staff cannot open them', pin_who() = 'staff|a' and cansee() = '');
select ck('staff cannot save them', refused('co/gd/cfg/staffpay') and refused('co/ccf/cfg/teambank'));
update docs set data = jsonb_set(data,'{list,2,basic}','99999'), base_ver = updated_at where path='co/gd/cfg/staff';
select ck('an old app cannot put pay back in the open list', (select not (data->'list'->2 ? 'basic') from docs where path='co/gd/cfg/staff'));
select pin_check('gd','acc','2223',true);
select ck('accounts can open them', cansee() = 'co/ccf/cfg/teambank co/gd/cfg/staffpay');
update docs set data = jsonb_set(data,'{list,2,basic}','41000'), base_ver = updated_at where path='co/gd/cfg/staffpay';
select ck('accounts save lands', (select data->'list'->2->>'basic' = '41000' from docs where path='co/gd/cfg/staffpay'));
select login('crew@x','s4');
select ck('crew home sign-in cannot open them, still opens the team list', cansee() = '' and exists(select 1 from docs where path='co/ccf/cfg/team'));
reset role; select set_config('t.jwt','',false);
update docs set data = jsonb_set(data,'{list,2,basic}','40000') where path='co/gd/cfg/staffpay';
drop trigger docs_pay_strip on docs;
update public.docs d set updated_at = now(), data = jsonb_set(d.data, '{list}', (select jsonb_agg(o || coalesce((select p from jsonb_array_elements(b.data->'list') p where p->>'id' = o->>'id'), '{}') order by n) from jsonb_array_elements(d.data->'list') with ordinality x(o, n)))
from public.docs b where (d.path, b.path) in (('co/gd/cfg/staff','co/gd/cfg/staffpay'), ('co/ccf/cfg/team','co/ccf/cfg/teambank'));
select ck('undo gives back the same lists', (select bool_and((select jsonb_agg(o - 'pin') from jsonb_array_elements(d.data->'list') o) = (select jsonb_agg(o - 'pin') from jsonb_array_elements(b.data->'list') o)) from docs d join before_run b using (path)));

-- faster reading: tests for setup-read-speed.sql. Every kind of sign-in must see exactly the same lines before and after
reset role; select set_config('t.jwt','',false);
create table seen_before(k text, paths text); create table seen_after(k text, paths text); grant all on seen_before, seen_after to authenticated;
create function look(t text) returns void language plpgsql as $$ declare w record; begin
  for w in select * from (values ('nobody','studio@x','none'),('counter','studio@x','s1'),('other device','studio@x','s2'),('owner','vasanthan@msn.com','s3'),('crew','crew@x','s4')) v(k,e,s) loop
    perform login(w.e, w.s); execute format('insert into %I select %L, string_agg(path, '' '' order by path collate "C") from docs', t, w.k); end loop; end $$;
set role authenticated; select look('seen_before'); reset role;
\i setup-read-speed.sql
\i setup-read-speed.sql
set role authenticated; select look('seen_after'); reset role;
select ck('faster rule: '||count(*)||' kinds of sign-in see the same lines as before', count(*) = 5 and bool_and(a.paths is not distinct from b.paths)) from seen_before a join seen_after b using (k);
select ck('and they do differ from each other', count(distinct paths) >= 3) from seen_before;
