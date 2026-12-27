-- Throwaway-database test for setup-bill-numbers.sql (made-up bills). Run: tests/bill-numbers.sh
\set ON_ERROR_STOP 1
create role anon; create role authenticated;
create schema auth; create function auth.role() returns text language sql stable as $$ select nullif(current_setting('t.role', true), '') $$; grant usage on schema auth to authenticated;
create table docs(path text primary key, coll text, data jsonb, ts text, updated_at timestamptz default now(), base_ver timestamptz);
-- a computer that may add bills but not read the other bills: the number must be right all the same
alter table docs enable row level security; grant select, insert, update on docs to authenticated;
create policy a on docs for insert to authenticated with check (true); create policy u on docs for update to authenticated using (true); create policy r on docs for select to authenticated using (path like '%/mine%');
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
insert into docs(path, coll, data) values ('co/gd/cfg/settings', 'co/gd/cfg', '{"prefix":"GD-","seqFloor":{"FL-":70}}'),
 ('co/gd/orders/a', 'co/gd/orders', '{"no":"GD-0874","series":"GD-","seq":874,"total":500}'), ('co/gd/orders/b', 'co/gd/orders', '{"no":"GD-0874","series":"GD-","seq":874,"total":500,"status":"cancelled"}'), ('co/gd/orders/c', 'co/gd/orders', '{"no":"GD-0877","series":"GD-","seq":877}');
\i setup-rec-lock.sql
\i setup-bill-numbers.sql
\i setup-bill-numbers.sql
create function save(id text, d jsonb) returns jsonb language plpgsql as $$ declare r jsonb; begin insert into docs(path, coll, data) values ('co/gd/orders/' || id, 'co/gd/orders', d) on conflict (path) do update set data = excluded.data returning data into r; return r; end $$;
select ck('bills that already share a number are left alone', (select count(*) = 2 from docs where data->>'no' = 'GD-0874'));
set role authenticated;
select ck('a free number stays', save('mine1', '{"no":"GD-0878","series":"GD-","seq":878,"total":1}') = '{"no":"GD-0878","series":"GD-","seq":878,"total":1}');
select ck('a taken number: the next free one, the app is told', save('mine2', '{"no":"GD-0878","series":"GD-","seq":878,"total":2}') = '{"no":"GD-0879","series":"GD-","seq":879,"total":2,"wasNo":"GD-0878"}');
select ck('an old copy saved over it does not bring the number back', save('mine2', '{"no":"GD-0878","series":"GD-","seq":878,"total":3}') = '{"no":"GD-0879","series":"GD-","seq":879,"total":3,"wasNo":"GD-0878"}');
select ck('a normal change keeps everything', save('mine2', '{"no":"GD-0879","series":"GD-","seq":879,"total":4,"wasNo":"GD-0878"}')->>'total' = '4');
select ck('the first bill can still be changed', save('mine1', '{"no":"GD-0878","series":"GD-","seq":878,"total":9}') = '{"no":"GD-0878","series":"GD-","seq":878,"total":9}');
reset role;
select ck('one of the old pair can still be changed and keeps its number', save('b', '{"no":"GD-0874","series":"GD-","seq":874,"total":500,"status":"new"}')->>'no' = 'GD-0874');
select ck('another series counts for itself', save('n1', '{"no":"FL-0001","series":"FL-","seq":1}')->>'no' = 'FL-0001' and save('n2', '{"no":"FL-0001","series":"FL-","seq":1}')->>'no' = 'FL-0071');
select ck('online store bills are not touched', save('w1', '{"no":"OG-0005","series":"OG-","seq":5}')->>'no' = 'OG-0005' and save('w2', '{"no":"OG-0005","series":"OG-","seq":5}')->>'no' = 'OG-0005');
insert into docs(path, coll, data) values ('co/ccf/jobs/1', 'co/ccf/jobs', '{"no":"GD-0878","series":"GD-"}');
select ck('other records are not touched', (select data->>'no' = 'GD-0878' from docs where path = 'co/ccf/jobs/1'));
select ck('after 9999 the number grows', save('g1', '{"no":"XX-9999","series":"XX-","seq":9999}')->>'no' = 'XX-9999' and save('g2', '{"no":"XX-9999","series":"XX-","seq":9999}')->>'no' = 'XX-10000');
