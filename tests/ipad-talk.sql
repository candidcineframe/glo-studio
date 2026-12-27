\set ON_ERROR_STOP on
create role anon; create role authenticated; create role service_role;
create table public.docs(path text primary key, coll text, data jsonb, ts text, updated_at timestamptz default now(), base_ver timestamptz);
insert into docs(path, coll, data) values ('co/gd/orders/1', 'co/gd/orders', '{"rev":1}');
\i setup-ipad-talk.sql
\i setup-ipad-talk.sql
create function pg_temp.ok(c boolean, t text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FAIL: %', t; end if; raise notice 'ok: %', t; end $$;
set role service_role;
select pg_temp.ok(ipad_talk_keep('{"rev":1,"usd":0.25}', null), 'the first entry') \g /dev/null
select pg_temp.ok(not ipad_talk_keep('{"rev":1}', null), 'a second first entry changes nothing') \g /dev/null
select pg_temp.ok(ipad_talk_keep('{"rev":2,"usd":0.5}', 1), 'the next entry') \g /dev/null
select pg_temp.ok(not ipad_talk_keep('{"rev":2,"usd":0}', 1), 'an old number changes nothing') \g /dev/null
select pg_temp.ok(not ipad_talk_keep('[]', 2) and not ipad_talk_keep(null, 2) and not ipad_talk_keep(jsonb_build_object('x', repeat('a', 40000)), 2), 'only a small record') \g /dev/null
do $$ begin insert into docs(path) values ('x'); raise exception 'FAIL: the server wrote elsewhere'; exception when insufficient_privilege then raise notice 'ok: the server can write nothing else'; end $$;
set role anon; do $$ begin perform ipad_talk_keep('{"rev":3}', 2); raise exception 'FAIL: anon'; exception when insufficient_privilege then raise notice 'ok: not from outside'; end $$;
set role authenticated; do $$ begin perform ipad_talk_keep('{"rev":3}', 2); raise exception 'FAIL: staff'; exception when insufficient_privilege then raise notice 'ok: not from a staff device'; end $$;
reset role; select pg_temp.ok((select data->>'usd' from docs where path = 'co/gd/live/ipadtalk') = '0.5' and (select count(*) from docs) = 2 and (select data from docs where path = 'co/gd/orders/1') = '{"rev":1}', 'nothing else was touched') \g /dev/null
