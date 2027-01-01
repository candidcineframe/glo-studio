#!/bin/sh
# Tests setup-answer-page.sql in a throwaway local Postgres 16. Never touches the live database.
set -e; cd "$(dirname "$0")/..";
# the live server refuses UPDATE and DELETE without WHERE (safeupdate), a plain Postgres does not
if grep -nE "(update public\.[a-z_]+ set|delete from public)" setup-answer-page.sql | grep -v " where "; then echo "FAILED: update or delete without where"; exit 1; fi
 B=${PGBIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d)
trap '"$B/pg_ctl" -D "$D/db" -m immediate stop >/dev/null 2>&1; rm -rf "$D"' EXIT
"$B/initdb" -D "$D/db" -U postgres -A trust >/dev/null
"$B/pg_ctl" -D "$D/db" -o "-k $D -c listen_addresses=''" -w -l "$D/log" start >/dev/null
"$B/psql" -h "$D" -U postgres -q -f tests/answer-page.sql >"$D/out" 2>&1 || { cat "$D/out"; exit 1; }
grep -c "ok:" "$D/out" | sed "s/$/ checks passed/"
