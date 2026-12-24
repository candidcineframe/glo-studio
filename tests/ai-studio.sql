-- Throwaway-database test for setup-ai-studio.sql (made-up people and PINs). Run: tests/ai-studio.sh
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
\i setup-ai-studio.sql
\i setup-ai-studio.sql

set role anon;
select ck('no sign-in: nothing', fails($$select notice_mine('n123')$$) and fails('select * from notice_accepts'));
reset role; set role authenticated;
select ses('s1');
select ck('nobody typed a PIN', notice_mine('n123')->>'error' = 'login' and notice_accept('n123','en',repeat('w',30))->>'error' = 'login');
select pin_check('gd','b','4444',true);
select ck('not before the new PIN is chosen', notice_accept('n123','en',repeat('w',30))->>'error' = 'login');
select pin_check('gd','a','3333',true);
select ck('not yet accepted', notice_mine('n123') = '{"ok":true,"accepted":false}');
select ck('odd input is refused', notice_accept('N 1','en',repeat('w',30))->>'error' = 'notice' and notice_accept('n123','si',repeat('w',30))->>'error' = 'notice' and notice_accept('n123','en','')->>'error' = 'notice');
select ck('accepted', notice_accept('n123','ta',repeat('w',30),'aistudio','Mac') = '{"ok":true}');
select ck('remembered', notice_mine('n123') = '{"ok":true,"accepted":true}');
select ck('new words ask again', notice_mine('n124') = '{"ok":true,"accepted":false}');
select ck('the first one stays', notice_accept('n123','en',repeat('x',30))->>'ok' = 'true');
select ck('staff cannot read the list', (select count(*) from notice_accepts) = 0);
select ck('nobody writes it directly', fails($$insert into notice_accepts(co,sid,version,lang,words) values ('gd','m','n123','en','x')$$) and fails($$delete from notice_accepts$$) and fails($$update notice_accepts set sid = 'm'$$));
select ck('the helper is not reachable', fails('select _desk_me()'));
select ses('s2'); select pin_check('ccf','c1','5555',true);
select ck('another person, another answer', notice_mine('n123') = '{"ok":true,"accepted":false}');
select ses('s3','crew@x');
select ck('a crew phone has no desk', notice_mine('n123')->>'error' = 'login');
select ses('s4'); select pin_check('gd','owner','1111',true);
select ck('the owner reads who, when and which words', (select count(*) = 1 and min(sid) = 'a' and min(lang) = 'ta' and min(words) = repeat('w',30) from notice_accepts));
