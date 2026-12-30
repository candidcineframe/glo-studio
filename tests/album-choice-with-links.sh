#!/bin/bash
# setup-one-link.sql first, then setup-album-choice.sql, together in a throwaway Postgres: all checks of the couples' page test run with the real
# gallery tables and both scripts, plus the checks below. ONE = a copy of glo-studio with setup-one-link.sql and tests/one-link; PORTAL = ccf-client-portal (branch claude/one-link).
# The films on top of this gallery: OPEN=setup-album-choice.sql bash tests/one-link/run.sh
set -e; H="$(cd "$(dirname "$0")/.." && pwd)"; ONE=${ONE:-$H}; W=$(mktemp -d); trap 'rm -rf $W' EXIT
mkdir -p $W/a/tests/one-link $W/p/sql; cp $ONE/setup-*.sql $W/a/; cp $PORTAL/sql/*.sql $H/setup-gallery.sql $H/setup-album-choice.sql $W/p/sql/; cp $ONE/tests/one-link/run.sh $ONE/tests/one-link/films.sql $W/a/tests/one-link/
python3 - "$ONE/tests/one-link/one-link.sql" "$W/a/tests/one-link/one-link.sql" <<'P'
import re,sys
s=open(sys.argv[1]).read()
def sub(a,b,n=1):
    global s
    assert s.count(a)>=1,a; s=s.replace(a,b) if not n else s.replace(a,b,n)
s,n=re.subn(r"create table gallery\(.*\n",r"""create role service_role bypassrls; create function auth.role() returns text language sql stable as $$ select current_setting('t.role',true) $$;
create schema storage; create table storage.buckets(id text primary key, name text, public boolean); create table storage.objects(bucket_id text, name text);
\\i sql/setup-gallery.sql
create function gallery_log(p_g text, p_action text, p_detail text) returns void language sql as $$ select $$; create function album_brand(p text) returns jsonb language sql as $$ select '{}'::jsonb $$;
create function gallery_send_logged(p_g text, p_what text) returns jsonb language sql security definer as $$ select public.gallery_send(p_g, p_what) $$;
""",s); assert n==1
s,n=re.subn(r"insert into gallery values .*\n","""insert into gallery(id,title,job_id,data) values ('gal1','Wedding','old','{"dir":"newfolder"}'); insert into gallery_item(gallery_id,kind,section,name,sort,thumb,path) values ('gal1','photo','01','1.jpg',1,'a/t.jpg','a/p.jpg'),('gal1','photo','01','2.jpg',2,'a/t2.jpg','a/p2.jpg');
""",s); assert n==1
sub("\\i sql/setup-one-link.sql\n\\i sql/setup-one-link.sql\n","\\i sql/setup-one-link.sql\n\\i sql/setup-one-link.sql\n\\i sql/setup-album-choice.sql\n\\i sql/setup-album-choice.sql\n")
i=s.index("reset role; select ck('gallery name leads to the gallery'")
s=s[:i]+r"""reset role; set t.role='authenticated'; select ck('BOTH: our choice shown', gallery_ours_save('gal1', array[(select min(id) from gallery_item)], '{"spreads":[1]}', true, 'x')->'ours'->>'count'='1'); set t.role='anon'; set role anon;
select ck('BOTH: the couple gets our choice', o->'picks'<>'[]' and o->'album'->'spreads' is not null and (o->'items')::text like '%"ours"%') from gallery_open('gal1') o;
reset role; create temp table lk as select kv('lg') g; grant select on lk to anon; set role anon;
select ck('BOTH: who only looks sees the photos and nothing else', o->>'look'='true' and jsonb_array_length(o->'items')=2 and o->'picks'='[]' and not o ? 'album' and o->'links'='{}' and position('gal1' in o::text)=0) from lk, gallery_open(g) o;
select no('BOTH: and cannot mark', 'select gallery_pick_set((select g from lk), 1, true)'); select no('BOTH: or send', $$select gallery_send_logged((select g from lk), 'photos')$$);
reset role; update gallery set data='{}' where id='gal1'; set role anon; select ck('BOTH: an older gallery is closed for them', (select gallery_open(g) from lk) is null) ; select ck('BOTH: and open for the couple', gallery_open('gal1') is not null);
reset role; update gallery set data='{"dir":"newfolder"}' where id='gal1'; set role anon;
"""+s[i:]
s=s.replace("gal1","gal1-made-up-gallery-01")
open(sys.argv[2],'w').write(s)
P
NOFILMS=1 PORTAL=$W/p bash $W/a/tests/one-link/run.sh 2>&1 | grep -vE '^psql.*ok:|^$'
