#!/bin/sh
# glo_public_order with ready-made items (setup-shop-order.sql) on a throwaway Postgres 16, made-up shop. Never touches the live database.
set -e; cd "$(dirname "$0")/.."; B=${PGBIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d)
trap '"$B/pg_ctl" -D "$D/db" -m immediate stop >/dev/null 2>&1' EXIT
"$B/initdb" -D "$D/db" -U postgres -A trust >/dev/null
"$B/pg_ctl" -D "$D/db" -o "-k $D -c listen_addresses=''" -w -l "$D/log" start >/dev/null
Q="$B/psql -h $D -U postgres -q -v ON_ERROR_STOP=1"
$Q -c "create role anon; create role authenticated; create role service_role; create role digi_reader; create role digi_chat_writer; create schema auth; create schema storage; create table storage.objects(bucket_id text, name text); create function auth.uid() returns uuid language sql as 'select null::uuid'; create table docs(path text primary key, coll text, data jsonb, ts text, updated_at timestamptz default now()); create function my_staff() returns text language sql as 'select null::text'; set check_function_bodies=off;" >/dev/null
(echo "set check_function_bodies=off;"; cat setup-live-extra.sql) | $Q -f - >/dev/null 2>"$D/e" || { grep -v NOTICE "$D/e"; exit 1; }
$Q -f setup-border-days.sql >/dev/null
[ -n "$SRC" ] && $Q -Atc "select md5(prosrc) from pg_proc where proname='glo_public_order'"
$Q -f setup-shop-order.sql >/dev/null
$Q >/dev/null <<'S'
insert into docs(path, coll, data) values ('co/gd/cfg/items','co/gd/cfg','{"list":[{"id":"f1","name":"Glass frame 8×12","price":2800,"kind":"frame","active":true},{"id":"f2","name":"Duro frame 8×12","price":2000,"kind":"frame","active":true},{"id":"s1","name":"plastic design frame 4x6","price":"3750","kind":"service"},{"id":"s2","name":"hidden one","price":100,"hidden":true},{"id":"s3","name":"no price","price":""}]}'),
 ('co/gd/cfg/settings','co/gd/cfg','{"counterOrder":["ctr"]}') on conflict (path) do update set data = excluded.data;
create function t(k text, d text, c boolean) returns text language plpgsql as $$ declare r jsonb; h text; begin
 r := public.glo_public_order(jsonb_build_object('token', left(md5(random()::text),24), 'name','Test','phone','077'||(1000000+floor(random()*8999999))::int,'get','Collect at GLO','day',(now() at time zone 'Asia/Colombo')::date,'items',
  jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('type','frame','kind',k,'size','8×12','border','Y20','fill','Frame only','days',d::int,'custom',c,'cw',9,'ch',11)))));
 if r ? 'error' then return r->>'error'; end if;
 select case when data->>'details' like '%1 DAY: check%' then ' check' else '' end into h from docs where data->>'no' = r->>'no';
 return ((r->>'day')::date - (now() at time zone 'Asia/Colombo')::date) || coalesce(h, ' no order'); end $$;
S
ok(){ r=$($Q -Atc "select t($1)" 2>&1); [ "$r" = "$2" ] && echo "ok   $3: $r" || { echo "FAIL $3: $r"; exit 1; }; }
ok "'Glass','1',false" "1 check" "one-day border"
ok "'Glass',null,false" "2" "old page without the days: 2 days as before"
ok "'Glass','7',false" "7" "seven days"
ok "'Glass','1',true" "2 check" "custom size: 2 days"
ok "'Duro','1',false" "1" "Duro as before"
$Q >/dev/null <<'S'
create function u(items jsonb) returns text language plpgsql as $$ declare r jsonb; d jsonb; begin
 r := public.glo_public_order(jsonb_build_object('token', left(md5(random()::text),24), 'name','Test','phone','077'||(1000000+floor(random()*8999999))::int,'get','Collect at GLO','day',(now() at time zone 'Asia/Colombo')::date,'items',items));
 if r ? 'error' then return r->>'error'; end if; select data into d from docs where data->>'no' = r->>'no';
 return (r->>'total')||' q'||(r->>'quotes')||' +'||((r->>'day')::date - (now() at time zone 'Asia/Colombo')::date)||' '||(d->'lines'->0->>'iid')||' x'||(d->'lines'->0->>'qty'); end $$;
S
oku(){ r=$($Q -Atc "select u('$1')" 2>&1); [ "$r" = "$2" ] && echo "ok   $3: $r" || { echo "FAIL $3: $r"; exit 1; }; }
oku '[{"type":"shop","item":"s1","qty":2,"price":1,"name":"x"}]' "7500 q0 +1 s1 x2" "price from the price list"
oku '[{"type":"shop","item":"s1","qty":999}]' "75000 q0 +1 s1 x20" "at most 20"
oku '[{"type":"shop","item":"s2","name":"Hidden"}]' "Hidden is not available now. Please remove it from the basket." "hidden item"
oku '[{"type":"shop","item":"s3","name":"No price"}]' "No price is not available now. Please remove it from the basket." "item without a price"
oku '[{"type":"shop","item":"s1","qty":1},{"type":"frame","kind":"Glass","size":"8×12","days":1,"border":"Y20"}]' "6550 q0 +1 s1 x1" "together with a frame"
