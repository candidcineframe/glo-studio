-- Throwaway-database test for setup-ipad.sql (made-up people and PINs). Run: tests/ipad.sh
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
create function _sl_hash(t text) returns text language sql immutable set search_path to 'pg_catalog' as $$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
\i setup-ipad.sql
\i setup-ipad.sql
update staff_pins set must_change = false;
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create function ses(n text, e text default 'studio@x') returns void language sql as $$ select set_config('t.jwt', case when n = '' then '' else jsonb_build_object('sub','00000000-0000-0000-0000-000000000001','role','authenticated','email',e,'session_id',n)::text end, false) $$;
create function fails(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
grant execute on function ck(text, boolean), ses(text, text), fails(text) to anon, authenticated;
insert into docs(path, coll, data) values
 ('co/gd/cfg/settings', 'co/gd/cfg', '{"studio":"GLO","phones":"secret-phone","whatsapp":"WA1","borderOut":["SP1"],"groups":[{"id":"photos","name":"Photos"}],"ipad":{"on":false,"hide":["h"]}}'),
 ('co/gd/cfg/items', 'co/gd/cfg', '{"list":[{"id":"a","name":"Passport photo","price":1000,"cost":77,"cat":"photos","kind":"photo","recipe":[{"m":"m1"}]},{"id":"b","name":"Print","price":200,"cat":"photos"},{"id":"q","name":"Restoration (quote)","price":0,"variable":true},{"id":"h","name":"Service charge","price":100},{"id":"x","name":"Old","price":5,"hidden":true},{"id":"z","name":"No price","price":0},{"id":"n","name":"NIC form","price":400,"form":"nic","addWith":"h"}]}'),
 ('co/gd/orders/o1', 'co/gd/orders', jsonb_build_object('status','new','ts',to_char(now(),'YYYY-MM-DD'),'name','Kavya','phone','0770000001','lines','[{"iid":"b"},{"iid":"h"}]'::jsonb));
create table t(k text primary key, v text); grant all on t to anon, authenticated;

set role anon; select ses('');
select ck('no key: nothing', kiosk_ipad('', 'menu')->>'error' = 'key' and kiosk_ipad(null, 'order', '{}')->>'error' = 'key' and kiosk_ipad('abc', 'state')->>'error' = 'key');
select ck('nobody outside makes a code or reads the tables', fails('select kiosk_ipad_code()') and fails('select kiosk_ipad_off()') and fails('select * from ipad_device') and fails('select _ipad_menu()') and fails($$select _ipad_lines('[]')$$) and fails('select * from docs'));
reset role; set role authenticated; select ses('s1');
select ck('a studio device without the owner makes no code', fails('select kiosk_ipad_code()'));
select ck('the PIN of the counter person is not enough', (pin_check('gd','a','3333',true)->>'ok')::boolean and fails('select kiosk_ipad_code()'));
select ck('the owner signs in', (pin_check('gd','owner','1111',true)->>'ok')::boolean);
insert into t values ('code', kiosk_ipad_code());
select ck('the owner gets 8 numbers', (select v from t where k = 'code') ~ '^\d{8}$');
reset role; set role anon; select ses('');
select ck('a wrong code', kiosk_ipad('', 'join', '{"code":"1"}')->>'error' = 'code');
insert into t select 'key', kiosk_ipad('', 'join', jsonb_build_object('code', (select v from t where k = 'code')))->>'key';
select ck('the right code gives a key', length((select v from t where k = 'key')) = 48);
select ck('the code works once', kiosk_ipad('', 'join', jsonb_build_object('code', (select v from t where k = 'code')))->>'error' = 'code');
create temp view kk as select v from t where k = 'key';
select ck('switched off: nothing', kiosk_ipad((select v from kk), 'menu')->>'error' = 'off');
reset role; update docs set data = jsonb_set(data, '{ipad,on}', 'true') where path = 'co/gd/cfg/settings'; set role anon;
select ck('the menu: only what customers may see', (select string_agg(x->>'id', ',') from jsonb_array_elements(kiosk_ipad((select v from kk), 'menu')->'items') x) = 'a,b,q,n');
select ck('no cost, stock, phone or name in it', kiosk_ipad((select v from kk), 'menu')::text !~ '77|m1|secret|Kavya|0770');
select ck('asked most: sold ones that are shown', kiosk_ipad((select v from kk), 'menu')->'top' = '["b"]');
insert into t select 'r1', kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa01","phone":"077 000 0001","name":"<b>Mala</b>","lang":"ta","lines":[{"id":"a","qty":2,"price":1},{"id":"b","qty":3},{"id":"h","qty":1},{"id":"x","qty":1},{"id":"q","qty":1}]}')::text;
select ck('an order: number 1, prices from the price list', (select v::jsonb from t where k = 'r1') = '{"no":1,"total":2600}');
select ck('the same order sent again stays one order', kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa01","lines":[{"id":"a","qty":9}]}') = '{"no":1,"total":2600}');
select ck('the answer is the same for a known and an unknown phone', kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa02","phone":"0719999999","lines":[{"id":"a","qty":1}]}') = '{"no":2,"total":1000}');
select kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa07","lang":"si","lines":[{"id":"a","qty":1,"note":"Border SP19, Portrait"},{"id":"a","qty":2,"note":"Border <b>SP2</b>\u0027;"},{"id":"a","qty":1,"note":"Border SP19, Portrait"}]}');
select ck('NIC says it needs a form and an envelope with it', (select x->>'form' = 'nic' and x->'plus' = '{"name":"Service charge","price":100}' from jsonb_array_elements(kiosk_ipad((select v from kk), 'menu')->'items') x where x->>'id' = 'n'));
select ck('two NIC, one envelope; the answer gives no details back', kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa21","phone":"0770000001","lines":[{"id":"n","qty":2}],"app":{"nic":{"via":"counter","people":[{"fullName":"KAVYA <b>TEST","dob":"1990-01-02","evil":"x"}]},"passport":{"via":"counter","people":[{"nameInit":"X"}]}}}') = '{"no":4,"total":900}');
select kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa22","phone":"0770000001","lines":[{"id":"n","qty":1}],"app":{"nic":"rubbish"}}'), kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa23","lines":[{"id":"a","qty":1}],"app":{"nic":{"via":"counter","people":[{"fullName":"X"}]}}}');
select ck('the menu has the shop WhatsApp and the borders out of stock', kiosk_ipad((select v from kk), 'menu') @> '{"wa":"WA1","out":["SP1"]}');
select ck('bad ones are refused', kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa03","phone":"12","lines":[{"id":"a","qty":1}]}')->>'error' = 'phone'
  and kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa04","lines":[{"id":"h","qty":1}]}')->>'error' = 'empty' and kiosk_ipad((select v from kk), 'order', '{"rid":"../x","lines":[]}')->>'error' = 'rid'
  and kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa05","lines":[{"id":"a","qty":-4},{"id":"a","qty":"x"}]}')->>'error' = 'empty' and kiosk_ipad((select v from kk), 'drop')->>'error' = 'act');
reset role;
select ck('what is saved', (select data->>'name' = 'bMala/b' and data->>'phone' = '0770000001' and data->>'st' = 'new' and data->>'lang' = 'ta' and jsonb_array_length(data->'lines') = 3 from docs where path = 'co/gd/ipad/aaaaaaaaaaaa01'));
select ck('two borders are two lines, the same border one; only plain letters', (select data->'lines' = '[{"iid":"a","name":"Passport photo","price":1000,"qty":2,"note":"Border SP19, Portrait"},{"iid":"a","name":"Passport photo","price":1000,"qty":2,"note":"Border bSP2b"}]' and data->>'lang' = 'si' from docs where path = 'co/gd/ipad/aaaaaaaaaaaa07'));
create temp table keep as select data from docs where path = 'co/gd/cfg/items';
update docs set data = jsonb_set(data, '{list}', data->'list' || '[{"id":"gf","name":"Glass frame 8×12","price":2800,"kind":"frame","cat":"frames"}]') where path = 'co/gd/cfg/items';
select kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa29","lines":[{"id":"custom-glass","qty":1,"note":"Custom 15 x 22 in"},{"id":"custom-wood","qty":1}]}');
select ck('a frame in another size: in the order without a price', (select data->>'total' = '0' and jsonb_array_length(data->'lines') = 1 and data->'lines'->0->>'name' = 'Glass frame, custom size' and not (data->'lines'->0 ? 'price') from docs where path = 'co/gd/ipad/aaaaaaaaaaaa29'));
update docs set data = (select data from keep) where path = 'co/gd/cfg/items'; delete from docs where path = 'co/gd/ipad/aaaaaaaaaaaa29';
select ck('typed details: only the fields of the form, for what was ordered', (select data->'app' = '{"nic":{"via":"counter","people":[{"fullName":"KAVYA  b TEST","dob":"1990-01-02"}]}}' from docs where path = 'co/gd/ipad/aaaaaaaaaaaa21'));
select ck('no details typed: the form by WhatsApp; no application: nothing', (select data->'app' = '{"nic":{"via":"whatsapp"}}' from docs where path = 'co/gd/ipad/aaaaaaaaaaaa22') and (select not data ? 'app' from docs where path = 'co/gd/ipad/aaaaaaaaaaaa23'));
update docs set updated_at = now() - interval '3 days' where path = 'co/gd/ipad/aaaaaaaaaaaa21'; select ck('an old one', (select data ? 'app' from docs where path = 'co/gd/ipad/aaaaaaaaaaaa21'));
set role anon; select kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa24","lines":[{"id":"a","qty":1}]}'); reset role;
select kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa41","pay":"Card","lines":[{"id":"a","qty":1}]}'), kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa42","pay":"<b>","lines":[{"id":"a","qty":1}]}');
select ck('cash or card goes along, nothing else', (select data->>'pay' from docs where path = 'co/gd/ipad/aaaaaaaaaaaa41') = 'Card' and (select not data ? 'pay' from docs where path = 'co/gd/ipad/aaaaaaaaaaaa42'));
delete from docs where path in ('co/gd/ipad/aaaaaaaaaaaa41', 'co/gd/ipad/aaaaaaaaaaaa42');
select ck('details older than 2 days leave the iPad order', (select not data ? 'app' and data ? 'lines' from docs where path = 'co/gd/ipad/aaaaaaaaaaaa21') and (select data ? 'app' from docs where path = 'co/gd/ipad/aaaaaaaaaaaa22'));
select ck('it is not a bill', (select count(*) from docs where coll = 'co/gd/orders') = 1);
-- the feedback discount of the typed number: by itself, never on government items, never a name
update docs set data = jsonb_set(data, '{list}', data->'list' || '[{"id":"g","name":"Online form","price":500,"gov":true}]') where path = 'co/gd/cfg/items';
insert into docs(path, coll, data) select 'co/gd/customers/' || p, 'co/gd/customers', jsonb_build_object('name', 'Kavya', 'voucher', '{"pct":10,"cap":500,"used":false,"from":"GD-1"}'::jsonb || v || jsonb_build_object('until', to_char(now() at time zone 'Asia/Colombo' + d, 'YYYY-MM-DD')))
  from (values ('0775550001', '{}'::jsonb, interval '0 day'), ('0775550002', '{"used":true}', interval '5 days'), ('0775550003', '{}', interval '-1 day'), ('0775550004', '{"pct":"x","cap":"y"}', interval '5 days')) q(p, v, d);
create function gf(ph text, l jsonb) returns jsonb language sql as $$ select kiosk_ipad((select v from t where k = 'key'), 'order', jsonb_build_object('rid', 'gggggggggg' || lpad((select count(*) from public.docs)::text, 4, '0'), 'phone', ph, 'lines', l)) - 'no' $$;
select ck('10% off by itself, on its last day too', gf('0775550001', '[{"id":"a","qty":1},{"id":"b","qty":2}]') = '{"total":1260,"off":140}');
select ck('it is written on the iPad order, the full prices stay', (select data->'vch' = '{"pct":10,"cap":500,"amt":140}' and data->'lines'->0->'price' = '1000' from docs where coll = 'co/gd/ipad' and data ? 'vch'));
select ck('never more than the limit', gf('077 555 0001', '[{"id":"a","qty":9}]') = '{"total":8500,"off":500}');
select ck('not on government items, but on the rest', gf('0775550001', '[{"id":"g","qty":2}]') = '{"total":1000}' and gf('0775550001', '[{"id":"g","qty":1},{"id":"a","qty":1}]') = '{"total":1400,"off":100}');
select ck('the envelope sold along counts, as on the bill', gf('0775550001', '[{"id":"n","qty":1}]') = '{"total":450,"off":50}');
select ck('used, too late, broken, unknown or no number: full price', gf('0775550002', '[{"id":"a","qty":1}]') = '{"total":1000}' and gf('0775550003', '[{"id":"a","qty":1}]') = '{"total":1000}' and gf('0775550004', '[{"id":"a","qty":1}]') = '{"total":1000}' and gf('0775559999', '[{"id":"a","qty":1}]') = '{"total":1000}' and gf('', '[{"id":"a","qty":1}]') = '{"total":1000}');
select ck('the iPad hears per cent and limit, no name', (select x->'gift' = '{"pct":10,"cap":500}' and x::text !~ 'Kavya|GD-1' from kiosk_ipad((select v from kk), 'state', '{"step":"shop","phone":"0775550001","lines":[{"id":"a","qty":1}]}') x));
select ck('staff see the sum', (select data->'vch'->'amt' = '100' from docs where path = 'co/gd/live/ipadnow'));
select ck('nothing about an unknown number', kiosk_ipad((select v from kk), 'state', '{"step":"shop","phone":"0775559999"}')->'gift' = 'null');
select ck('the discount itself is not used up by an iPad order', (select data->'voucher'->>'used' = 'false' from docs where path = 'co/gd/customers/0775550001'));
set role anon; select ck('nobody outside asks for a discount without the iPad key', fails($$select _ipad_gift('0775550001', '[]')$$)); reset role;
set role anon;
select ck('state: ready', kiosk_ipad((select v from kk), 'state', '{"step":"shop","phone":"0770000001","lines":[{"id":"b","qty":2}],"help":true}')->>'st' = 'on');
reset role; select ck('staff see it', (select data->>'step' = 'shop' and data->'lines'->0->>'name' = 'Print' and data->>'help' = 'true' and data->>'phone' = '0770000001' from docs where path = 'co/gd/live/ipadnow'));
create temp table seen as select updated_at u from docs where path = 'co/gd/live/ipadnow'; select pg_sleep(0.02); grant select on seen to anon;
set role anon; select kiosk_ipad((select v from kk), 'state', '{"step":"shop","phone":"0770000001","lines":[{"id":"b","qty":2}],"help":true}');
reset role; select ck('nothing new: not written again', (select updated_at from docs where path = 'co/gd/live/ipadnow') = (select u from seen));
set role anon; select kiosk_ipad((select v from kk), 'state', '{"step":"start","phone":"0770000001"}'); reset role;
select ck('after the customer the phone number is gone from the screen', (select data->>'phone' = '' and data->'lines' = '[]' from docs where path = 'co/gd/live/ipadnow'));
insert into docs(path, coll, data) values ('co/gd/live/ipad', 'co/gd/live', '{"st":"stop","msg":{"t":"hi","ts":"1"}}'); set role anon;
select ck('stopped by staff: told, and no order', kiosk_ipad((select v from kk), 'state')->>'st' = 'stop' and kiosk_ipad((select v from kk), 'state')->'msg'->>'t' = 'hi' and kiosk_ipad((select v from kk), 'order', '{"rid":"aaaaaaaaaaaa09","lines":[{"id":"a","qty":1}]}')->>'error' = 'stop');
select kiosk_ipad('', 'join', '{"code":"x"}') from generate_series(1, 9);
select ck('ten wrong codes: wait', kiosk_ipad('', 'join', '{"code":"x"}')->>'error' = 'wait');
reset role; set role authenticated; select ses('s1');
select ck('the owner disconnects every iPad', kiosk_ipad_off() = 1);
reset role; set role anon; select ses(''); select ck('the old key is dead', kiosk_ipad((select v from kk), 'menu')->>'error' = 'key');
