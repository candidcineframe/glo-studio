#!/bin/sh
# Tests setup-bill-numbers.sql in a throwaway local Postgres 16, also with 20 computers billing at the same moment. Never touches the live database.
set -e; cd "$(dirname "$0")/.."; B=${PGBIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d)
trap '"$B/pg_ctl" -D "$D/db" -m immediate stop >/dev/null 2>&1; rm -rf "$D"' EXIT
"$B/initdb" -D "$D/db" -U postgres -A trust >/dev/null
"$B/pg_ctl" -D "$D/db" -o "-k $D -c listen_addresses=''" -w -l "$D/log" start >/dev/null
P="$B/psql -h $D -U postgres -q -v ON_ERROR_STOP=1"
$P -f tests/bill-numbers.sql >"$D/out" 2>&1 || { cat "$D/out"; exit 1; }
for i in $(seq 1 20); do $P -c "insert into docs(path, coll, data) values ('co/gd/orders/many$i', 'co/gd/orders', '{\"no\":\"GD-0950\",\"series\":\"GD-\",\"seq\":950}')" & done; wait
$P -c "select ck('20 computers at once with the same number: 20 numbers, none twice, none skipped', (select count(distinct data->>'no') = 20 and min((data->>'seq')::int) = 950 and max((data->>'seq')::int) = 969 from docs where path like '%/many%'))" >>"$D/out" 2>&1 || { cat "$D/out"; exit 1; }
grep -c "ok:" "$D/out" | sed "s/$/ checks passed/"
