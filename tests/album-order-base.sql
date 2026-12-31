-- Made-up start for tests/album-order-ui.mjs, cut from album-order.sql
\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role bypassrls;
create schema extensions; create extension pgcrypto schema extensions;
create schema storage; create table storage.buckets(id text primary key, name text, public boolean); create table storage.objects(id int, bucket_id text); alter table storage.objects enable row level security;
grant usage on schema public, extensions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated;       -- as Supabase does
alter default privileges in schema public grant execute on functions to anon, authenticated;
create table docs(path text primary key, coll text, data jsonb, ts text, updated_at timestamptz default now()); alter table docs enable row level security;
create function pin_who() returns text language sql stable as $$ select coalesce(current_setting('t.who', true), '') $$;
insert into docs(path, coll, data) values
 ('co/ccf/cfg/settings', 'co/ccf/cfg', '{"invoiceBank":"SAMPLE BANK LINE","invEditors":["acc"],"extraSheet":3000}'),
 ('co/ccf/jobs/ja', 'co/ccf/jobs', '{"no":901,"title":"Sample album","client":"Sample Co","notes":"SECRET-NOTE","kind":"out","steps":{},"team":{"album":"SECRET-TEAM"}}'),
 ('co/ccf/jobs/jb', 'co/ccf/jobs', '{"no":902,"title":"OTHER-JOB","client":"OTHER-CLIENT","kind":"out","steps":{}}'),
 ('co/ccf/money/jb', 'co/ccf/money', '{"total":777777,"invoiceNo":9,"pays":[]}');
\i setup-gallery.sql
\i setup-album-order.sql
