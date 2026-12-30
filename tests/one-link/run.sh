#!/bin/bash
# One link for everything: database rules on a throwaway local Postgres, never the live one. PORTAL = a copy of ccf-client-portal (branch claude/one-link).
set -e; H="$(cd "$(dirname "$0")" && pwd)"; P=${PORTAL:-$H/../../../ccf-client-portal}; D=$(mktemp -d); B=$(ls -d /usr/lib/postgresql/*/bin | tail -1)
mkdir $D/sql $D/tests; cp $P/sql/*.sql $D/sql/; cp $H/../../setup-{couple,planner,plan-visits,one-link}.sql $D/sql/; cp $H/one-link.sql $D/tests/; cd $D
run(){ if [ "$(id -u)" = 0 ]; then chown -R postgres $D; su postgres -c "$1"; else bash -c "$1"; fi; }
run "$B/initdb -D $D/db -A trust >/dev/null && $B/pg_ctl -D $D/db -o \"-k $D -h ''\" -l $D/log -w start >/dev/null"; trap 'run "$B/pg_ctl -D $D/db stop -m immediate >/dev/null"; rm -rf $D' EXIT
run "psql -h $D -U postgres postgres -qAt -f tests/one-link.sql" >out 2>&1 || true; grep -E 'FAILED|ERROR' out || true
tail -3 out >&2; grep -q 'ok: LAST' out && echo "ALL PASSED: $(grep -c 'ok:' out)" || { echo STOPPED; exit 1; }
