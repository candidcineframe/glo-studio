-- Throwaway-database test for setup-desk-ups.sql (made-up people and jobs of the AI Studio project's own test). Run: tests/desk-ups.sh
\set ON_ERROR_STOP 1
\cd :desk
\i test-base.sql
\i :glo/setup-rec-lock.sql
\i :glo/setup-pin.sql
create schema if not exists storage; create table if not exists storage.objects(bucket_id text, name text);
create function can_read(p text) returns boolean language sql stable as $$ select true $$;
create function can_write(p text) returns boolean language sql stable as $$ select true $$;
\i :glo/setup-read-limits.sql
\i :glo/setup-cfg-lock.sql
\i :glo/setup-staff-apps.sql
\i :glo/setup-counter-duty.sql
\i setup-desk.sql
\i sample.sql
\i :glo/setup-office-google.sql
\i :glo/setup-desk-ups.sql
\i :glo/setup-desk-ups.sql
create function ck(n text, b boolean) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', n; end if; raise notice 'ok: %', n; end $$;
create table t(k text primary key, v text); create function g(x text) returns text language sql as $$ select v from t where k = x $$;
create function login(c text, s text, p text, mac text default 'key', w text default null) returns text language plpgsql as $$ declare r jsonb := public.desk_login(g(mac), c, s, p, w); begin insert into t values (s, r->>'token') on conflict (k) do update set v = excluded.v; return r->>'token'; end $$;
update staff_pins set must_change = false where not (co = 'ccf' and sid = 'c3');
insert into t select 'key', desk_key_add('Test Mac'); insert into t select 'key2', desk_key_add('Second Mac'); insert into t select 'trial', desk_key_add('Trial', 'ccf/c1', 'j1');
create function w(s text, mac text default 'key') returns jsonb language sql as $$ select desk_up_who(g(mac), g(s)) $$;
create function j(s text, job text, mac text default 'key') returns jsonb language sql as $$ select desk_up_job(g(mac), g(s), job) $$;
create function sv(s text, job text, rid text, st text, x jsonb default '{}') returns jsonb language sql as $$ select desk_up_save(g('key'), g(s), job, rid, st, x) $$;
create function whole(job text) returns jsonb language sql as $$ select data from docs where path = 'co/ccf/jobs/' || job $$;
create function told() returns bigint language sql as $$ select count(*) from activity_log where action = 'uploaded job photos' $$;
create function u(job text) returns jsonb language sql as $$ select data->'ups'->'finished' from docs where path = 'co/ccf/jobs/' || job $$;

select ck('closed to a Mac and to a browser', not exists (select 1 from pg_proc p, unnest(array['anon', 'authenticated']) r where p.proname like '%desk\_up\_%' and has_function_privilege(r, p.oid, 'execute')));
select ck('open to our server only', (select count(*) = 4 from pg_proc p where p.proname like 'desk\_up\_%' and has_function_privilege('service_role', p.oid, 'execute')));
select login('ccf', 'c1', '4444'), login('ccf', 'c2', '5555'), login('ccf', 'c3', '6666'), login('gd', 'g1', '2222'), login('gd', 'owner', '1111', 'key', 'ccf');
select ck('who: the person behind the login', w('c1') @> '{"ok":true,"desk":true,"co":"ccf","sid":"c1","name":"Arun","owner":false,"trial":false}');
select ck('who: the owner', (w('owner')->>'owner')::boolean and w('owner')->>'co' = 'gd');
select ck('who: a new PIN comes first', w('c3') = '{"error":"needs"}');
select ck('who: a wrong key', desk_up_who('wrong', g('c1')) = '{"error":"key"}');
select ck('who: a login of another Mac', w('c1', 'key2') = '{"error":"signin"}' and desk_up_who(g('key'), 'guess') = '{"error":"signin"}' and desk_up_who(g('key'), null) = '{"error":"signin"}');
update desk_sessions set at = now() - interval '19 hours' where sid = 'c2'; select ck('who: a login from 19 hours ago', w('c2') = '{"error":"signin"}'); select login('ccf', 'c2', '5555');
update docs set data = jsonb_set(data, '{list,1,active}', 'false') where path = 'co/ccf/cfg/team'; select ck('who: switched off in the staff list', w('c2') = '{"error":"signin"}'); update docs set data = data #- '{list,1,active}' where path = 'co/ccf/cfg/team';
select ck('job: Photo uploads not ticked', j('c1', 'j1') = '{"error":"off"}');
update docs set data = data || '{"photoUp":true}' where path = 'co/ccf/cfg/settings';
select ck('job: person without the tick', j('c1', 'j1') = '{"error":"rights"}');
insert into office_people(co, sid, uploads) values ('ccf', 'c1', true), ('gd', 'g1', true);
select ck('job: number and couple, no phone', j('c1', 'j1') = '{"no":"911","name":"Example family","at":"","up":null}');
select ck('job: somebody who works for GLO DIGITAL now', j('g1', 'j1') = '{"error":"company"}');
select ck('job: the owner, working for Candid Cine Frame', j('owner', 'j1')->>'no' = '911');
select ck('job: not there', j('c1', 'nothing') = '{"error":"gone"}' and j('c1', '../../gd/orders/o1') = '{"error":"gone"}');
update docs set data = data || '{"status":"cancelled"}' where path = 'co/ccf/jobs/j4'; select ck('job: cancelled', j('c1', 'j4') = '{"error":"gone"}');
insert into t values ('was', (select data::text from docs where path = 'co/ccf/jobs/j1'));

select ck('save: odd numbers and steps', sv('c1', 'j1', 'x', 'up') = '{"error":"bad"}' and sv('c1', 'j1', 'upload-1', 'ok') = '{"error":"bad"}' and u('j1') is null);
select ck('save: not without a start', sv('c1', 'j1', 'upload-1', 'check', '{"n":1}') = '{"error":"gone"}');
select ck('save: started', sv('c1', 'j1', 'upload-1', 'up', '{"folder":"F","link":"https://x/F","at":"A","n":0,"after":""}') @> '{"st":"up","by":"c1","n":0,"add":0,"folder":"F","after":""}' and whole('j1')->'ups'->>'at' = 'A');
select ck('save: the same start again counts once', sv('c1', 'j1', 'upload-1', 'up', '{"folder":"Z"}')->>'folder' = 'F' and jsonb_array_length(u('j1')->'log') = 1);
select ck('save: nothing else of the job moved', (select data - 'ups' = g('was')::jsonb from docs where path = 'co/ccf/jobs/j1'));
select ck('save: somebody else''s number', sv('c1', 'j1', 'upload-2', 'check', '{"n":1}') = '{"error":"gone"}');
select ck('save: all there', sv('c1', 'j1', 'upload-1', 'check', '{"n":6,"bytes":40250481,"add":6}') @> '{"st":"check","n":6,"bytes":40250481,"add":6,"by":"c1"}');
select ck('save: done twice counts once', sv('c1', 'j1', 'upload-1', 'check', '{"n":9}')->>'n' = '6' and jsonb_array_length(u('j1')->'log') = 2 and told() = 1);
select ck('save: a late start of a finished upload', sv('c1', 'j1', 'upload-1', 'up', '{}') = '{"error":"gone"}' and u('j1')->>'st' = 'check');
update docs set data = jsonb_set(data, '{ups,finished,st}', '"ok"') where path = 'co/ccf/jobs/j1';
select ck('save: done again after Confirm changes nothing', sv('c1', 'j1', 'upload-1', 'check', '{"n":1}')->>'st' = 'ok');
select ck('bin: after Confirm not by staff, never another folder', sv('c1', 'j1', '', 'bin', '{"folder":"F","n":5}') = '{"error":"confirmed"}' and sv('owner', 'j1', '', 'bin', '{"folder":"Z","n":5}') = '{"error":"gone"}' and u('j1')->>'n' = '6');
select ck('save: new photos need a new Confirm, the old record is kept', sv('c1', 'j1', 'upload-3', 'up', '{"folder":"F","link":"https://x/F","at":"A","n":6,"after":"2026"}')->>'st' = 'up' and u('j1')->'prev'->>'st' = 'ok');
select ck('save: going on after a break keeps the first mark', sv('c1', 'j1', 'upload-4', 'up', '{"folder":"F","link":"https://x/F","at":"A","n":7,"after":"2027"}')->>'after' = '2026' and u('j1')->'prev'->>'st' = 'ok' and not u('j1')->'prev' ? 'prev');
-- the management app holds an older copy: its save is refused, so it takes the new one first and nothing is lost
insert into t select 'ver', updated_at::text from docs where path = 'co/ccf/jobs/j1'; select sv('c1', 'j1', 'upload-4', 'check', '{"n":8,"bytes":1,"add":2}');
select set_config('request.jwt.claims', '{"role":"authenticated"}', false);
do $$ begin update docs set data = data || '{"title":"old copy"}', base_ver = g('ver')::timestamptz where path = 'co/ccf/jobs/j1'; raise exception 'FAILED: an old copy was saved'; exception when sqlstate 'GL409' then raise notice 'ok: a save from an old copy is refused'; end $$;
select set_config('request.jwt.claims', '', false);
do $$ begin for i in 1..15 loop perform sv('c1', 'j2', 'round-' || lpad(i::text, 4, '0'), 'up', '{"n":0}'); perform sv('c1', 'j2', 'round-' || lpad(i::text, 4, '0'), 'check', '{"n":0,"add":0,"bytes":0}'); end loop; end $$;
select ck('the list of what was done stays at 20', jsonb_array_length(u('j2')->'log') = 20 and u('j2')->'log'->19->>'a' = 'in');
create function s(who text, mac text default 'key') returns jsonb language sql as $$ select desk_up_state(g(mac), g(who)) $$;
select ck('state: the jobs with an upload, for who may', s('c1')->'on' = 'true' and s('c1')->'may' = 'true' and (select string_agg(x, ',' order by x) = 'j1,j2' from jsonb_object_keys(s('c1')->'jobs') x) and s('c1')->'jobs'->'j1'->>'st' = 'check');
select ck('state: nothing for who may not or works for GLO DIGITAL now', s('c2') = '{"on":true,"may":false,"jobs":{}}' and s('g1')->'on' = 'false' and s('g1')->'jobs' = '{}' and s('c3') = '{"error":"needs"}');
select login('ccf', 'c1', '4444', 'trial'); select ck('state: a trial key shows only its job', (select string_agg(x, ',') = 'j1' from jsonb_object_keys(s('c1', 'trial')->'jobs') x));
select ck('trial key: only its own job', (w('c1', 'trial')->>'trial')::boolean and j('c1', 'j1', 'trial')->>'no' = '911' and j('c1', 'j2', 'trial') = '{"error":"trial"}');
update desk_keys set revoked = true where label = 'Trial'; select ck('a revoked key', w('c1', 'trial') = '{"error":"key"}');
-- left ready for tests/desk-ups.mjs
select login('ccf', 'c1', '4444'), login('ccf', 'c2', '5555'), login('gd', 'owner', '1111', 'key', 'ccf');
create function env() returns jsonb language sql as $$ select jsonb_object_agg(k, v) from t where k in ('key', 'c1', 'c2', 'owner') $$;
