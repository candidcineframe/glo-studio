#!/bin/sh
# Tests setup-album-choice.sql in a throwaway local Postgres 16. Never touches the live database.
set -e; cd "$(dirname "$0")/.."; B=${PGBIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d)
RUN=; [ "$(id -u)" = 0 ] && { chown postgres "$D"; RUN="runuser -u postgres --"; }
trap '$RUN "$B/pg_ctl" -D "$D/db" -m immediate stop >/dev/null 2>&1; rm -rf "$D"' EXIT
$RUN "$B/initdb" -D "$D/db" -U postgres -A trust >/dev/null
$RUN "$B/pg_ctl" -D "$D/db" -o "-k $D -c listen_addresses=''" -w -l "$D/log" start >/dev/null
psql -h "$D" -U postgres -q -f tests/album-choice.sql >"$D/out" 2>&1 || { cat "$D/out"; exit 1; }
grep -c "ok:" "$D/out" | sed "s/$/ checks passed/"
