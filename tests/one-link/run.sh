#!/bin/bash
# One link for everything: database rules on a throwaway local Postgres, never the live one. PORTAL = a copy of ccf-client-portal (branch claude/one-link).
set -e; H="$(cd "$(dirname "$0")" && pwd)"; P=${PORTAL:-$H/../../../ccf-client-portal}; D=$(mktemp -d); B=$(ls -d /usr/lib/postgresql/*/bin | tail -1)
mkdir $D/sql $D/tests; cp $P/sql/*.sql $D/sql/; cp $H/../../setup-{couple,planner,plan-visits,one-link,one-link-films}.sql $D/sql/; sed -n '/^create or replace function public._sl_datealert/,/^create trigger "date alert"/p' $H/../../setup-date-alert.sql >$D/sql/alert.sql; cp $H/{one-link,films}.sql $D/tests/; sed '/^create function ck(/,$d;s/create role [a-z_]*\( bypassrls\)\?; \?//g' $H/one-link.sql >$D/tests/prelude.sql; sed -n '/^create or replace function public.gallery_open/,/^end \$\$;/p' ${OPEN:-$H/../../setup-gallery.sql} >$D/tests/open.sql; cd $D
run(){ if [ "$(id -u)" = 0 ]; then chown -R postgres $D; su postgres -c "$1"; else bash -c "$1"; fi; }
run "$B/initdb -D $D/db -A trust >/dev/null && $B/pg_ctl -D $D/db -o \"-k $D -h ''\" -l $D/log -w start >/dev/null"; trap 'run "$B/pg_ctl -D $D/db stop -m immediate >/dev/null"; rm -rf $D' EXIT
run "psql -h $D -U postgres postgres -qAt -f tests/one-link.sql" >out 2>&1 || true; [ -n "$NOFILMS" ] || { run "createdb -h $D -U postgres films"; run "psql -h $D -U postgres films -qAt -f tests/films.sql" >out2 2>&1 || true; grep -E 'FAILED|ERROR' out2 || true; grep -q 'ok: LAST' out2 && echo "FILMS PASSED: $(grep -c 'ok:' out2)" || { echo FILMS STOPPED; tail -5 out2; }; }
grep -E 'FAILED|ERROR' out || true
tail -3 out >&2; grep -q 'ok: LAST' out && echo "ALL PASSED: $(grep -c 'ok:' out)" || { echo STOPPED; exit 1; }
