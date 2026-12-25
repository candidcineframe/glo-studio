#!/bin/sh
# Tests setup-desk-ups.sql, then a whole upload from AI Studio (core.js + that database + a made-up Google) in a throwaway local Postgres 16. Never touches the live database.
# AI_STUDIO = a copy of the ai-studio repo (its supabase/desk scripts are used as they are).
set -e; cd "$(dirname "$0")/.."; B=${PGBIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d); chmod 755 "$D"; DESK="$(cd "${AI_STUDIO:-../ai-studio}/supabase/desk" && pwd)"
AS=; [ "$(id -u)" = 0 ] && { chown postgres "$D"; AS="setpriv --reuid=postgres --regid=postgres --clear-groups"; }
trap '$AS "$B/pg_ctl" -D "$D/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$D"' EXIT
$AS "$B/initdb" -D "$D/db" -U postgres -A trust -E UTF8 --locale=C.UTF-8 >/dev/null
$AS "$B/pg_ctl" -D "$D/db" -o "-k $D -c listen_addresses=''" -w -l "$D/log" start >/dev/null
"$B/psql" -h "$D" -U postgres -q -v glo="$PWD" -v desk="$DESK" -f tests/desk-ups.sql >"$D/out" 2>&1 || { grep -v "ok:\|NOTICE:" "$D/out" | tail -25; exit 1; }
echo "$(grep -c 'ok:' "$D/out") database checks passed"
PGHOST="$D" PGUSER=postgres PSQL="$B/psql" node tests/desk-ups.mjs
