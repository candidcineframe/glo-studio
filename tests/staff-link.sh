#!/bin/sh
# Tests setup-staff-link.sql in a throwaway local Postgres 16. Never touches the live database.
set -e; cd "$(dirname "$0")/.."; B=${PGBIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d)
trap '"$B/pg_ctl" -D "$D/db" -m immediate stop >/dev/null 2>&1; rm -rf "$D"' EXIT
"$B/initdb" -D "$D/db" -U postgres -A trust >/dev/null
"$B/pg_ctl" -D "$D/db" -o "-k $D -c listen_addresses=''" -w -l "$D/log" start >/dev/null
# the date requests as they are on the live database, out of setup-live-extra.sql
awk '/^create table if not exists public.ccf_date_requests/{print} /^CREATE OR REPLACE FUNCTION public.(_ccf_(date_order|date_state|day_busy|pays|only_wedding)|ccf_date_(ask|settle|status))\(/{on=1} on{print} /^;$/{on=0}' setup-live-extra.sql >"$D/live.sql"; chmod 755 "$D"
"$B/psql" -h "$D" -U postgres -q -v live="$D/live.sql" -f tests/staff-link.sql >"$D/out" 2>&1 || { cat "$D/out"; exit 1; }
grep -c "ok:" "$D/out" | sed "s/$/ checks passed/"
