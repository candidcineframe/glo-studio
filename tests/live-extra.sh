#!/bin/sh
# Checks that setup-live-extra.sql loads on an empty throwaway Postgres 16 (stand-ins for what the other scripts make). Never touches the live database.
set -e; cd "$(dirname "$0")/.."; B=${PGBIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d)
trap '"$B/pg_ctl" -D "$D/db" -m immediate stop >/dev/null 2>&1; rm -rf "$D"' EXIT
"$B/initdb" -D "$D/db" -U postgres -A trust >/dev/null
"$B/pg_ctl" -D "$D/db" -o "-k $D -c listen_addresses=''" -w -l "$D/log" start >/dev/null
Q="$B/psql -h $D -U postgres -q -v ON_ERROR_STOP=1"
$Q -c "create role anon; create role authenticated; create role service_role; create role digi_reader; create role digi_chat_writer; create schema auth; create schema storage; create table storage.objects(bucket_id text, name text); create function auth.uid() returns uuid language sql as 'select null::uuid'; create table docs(path text primary key, coll text, data jsonb, ts text, updated_at timestamptz default now()); create function my_staff() returns text language sql as 'select null::text'; set check_function_bodies=off;" >/dev/null
(echo "set check_function_bodies=off;"; cat setup-live-extra.sql) | $Q -f - >/dev/null 2>"$D/e" || { grep -v NOTICE "$D/e"; exit 1; }
$Q -Atc "select count(*)||' functions, '||(select count(*) from pg_policies)||' policies, '||(select count(*) from pg_tables where schemaname='public')-1||' tables loaded' from pg_proc where pronamespace='public'::regnamespace and proname<>'my_staff'"
