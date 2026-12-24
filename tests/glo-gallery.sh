#!/bin/sh
# Tests setup-glo-gallery.sql in a throwaway local Postgres 16. Never touches the live database.
# setup-glo-gallery.sql stands alone. With AI_SQL=<place of setup-ai-studio.sql> the part for AI Studio is tested too;
# with DESK_SQL=<ai-studio repo>/supabase/desk/setup-desk.sql it is tested beside that staff login.
set -e; cd "$(dirname "$0")/.."; B=${PGBIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d)
trap '"$B/pg_ctl" -D "$D/db" -m immediate stop >/dev/null 2>&1; rm -rf "$D"' EXIT
"$B/initdb" -D "$D/db" -U postgres -A trust >/dev/null
"$B/pg_ctl" -D "$D/db" -o "-k $D -c listen_addresses=''" -w -l "$D/log" start >/dev/null
"$B/psql" -h "$D" -U postgres -q ${AI_SQL:+-v ai="$AI_SQL"} ${DESK_SQL:+-v desk="$DESK_SQL"} -f tests/glo-gallery.sql >"$D/out" 2>&1 || { cat "$D/out"; exit 1; }
grep -c "ok:" "$D/out" | sed "s/$/ checks passed/"
