#!/bin/sh
# Tests setup-glo-gallery.sql in a throwaway local Postgres 16. Never touches the live database.
# Needs setup-ai-studio.sql: from this folder once it is merged, else give its place in AI_SQL.
set -e; cd "$(dirname "$0")/.."; B=${PGBIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d); AI=${AI_SQL:-setup-ai-studio.sql}
trap '"$B/pg_ctl" -D "$D/db" -m immediate stop >/dev/null 2>&1; rm -rf "$D"' EXIT
"$B/initdb" -D "$D/db" -U postgres -A trust >/dev/null
"$B/pg_ctl" -D "$D/db" -o "-k $D -c listen_addresses=''" -w -l "$D/log" start >/dev/null
"$B/psql" -h "$D" -U postgres -q -v ai="$AI" -f tests/glo-gallery.sql >"$D/out" 2>&1 || { cat "$D/out"; exit 1; }
grep -c "ok:" "$D/out" | sed "s/$/ checks passed/"
