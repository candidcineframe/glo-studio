-- Wedding date requests on Vasanth's phone (setup-date-alert.sql). Runs inside tests/staff-link.sql, after "Claude needs you".
set check_function_bodies = off;
\i :live
set check_function_bodies = on;
alter table ccf_date_requests enable row level security;
\i setup-date-alert.sql
\i setup-date-alert.sql
create function dn(w text, act text, a jsonb default '{}') returns jsonb language sql as $$ select date_need((select tok from tk where who = w), act, a) $$;
create function ask(n int, ph text default '0771234567') returns jsonb language sql security definer set search_path = public, extensions as $$ select ccf_date_ask(jsonb_build_object('date', dd(n), 'bride', 'Malar', 'groom', 'Kumaran', 'phone', ph, 'venue', 'Town Hall')) $$;
create function dr(n int) returns text language sql security definer as $$ select id::text from public.ccf_date_requests where day = dd(n)::date order by created_at desc limit 1 $$;
select rings();
select ck('date: a couple can ask', (ask(40)->>'ok')::boolean);
select ck('date: only the owner is rung', rings() = 'date:ccf:own:');
select ck('date: the alert has no name, number or date', not exists (select 1 from link_alert a where a.k = 'date' and to_jsonb(a)::text ~ 'Malar|0771234567'));
set role anon;
select ck('date: helpers and the table are closed', fails('select _sl_datealert()') and fails('select * from ccf_date_requests'));
select ck('date: the owner reads it, the staff do not', dn('own','list')->'list'->0 @> '{"names":"Malar & Kumaran","venue":"Town Hall","st":"waiting","busy":false,"jobs":[]}' and dn('a','list')->>'error' = 'who' and dn('c1','list')->>'error' = 'who' and dn('none','list')->>'error' = 'phone' and dn('a','free',jsonb_build_object('id',dr(40)))->>'error' = 'who');
reset role; update link_phones set pin_at = now() - interval '19 hours' where sid = 'owner'; set role anon; select ck('date: not without the PIN', dn('own','free',jsonb_build_object('id',dr(40)))->>'error' = 'pin'); reset role; update link_phones set pin_at = now();
set role anon; select ck('date: free', dn('own','free',jsonb_build_object('id',dr(40))) @> '{"ok":true,"list":[]}'); reset role;
select ck('date: the couple has the owner''s answer', (select status = 'free' and answered_by = 'owner' and seen from ccf_date_requests where id::text = dr(40)));
select ck('date: an answer does not ring', rings() = '');
update ccf_date_requests set req = jsonb_build_object('at', now(), 'quote', '{"pkg":"Gold","total":500000}'::jsonb) where id::text = dr(40);
select ck('date: choosing a package rings too', rings() = 'datebook:ccf:own:');
set role anon; select ck('date: the wish to book is shown', dn('own','list')->'list'->0 @> '{"st":"requested","pkg":"Gold","total":500000}'); 
select ck('date: not free', dn('own','taken',jsonb_build_object('id',dr(40))) @> '{"ok":true,"list":[]}'); 
select ask(2); select ck('date: a day with a job is not free', dn('own','list')->'list'->0 @> '{"busy":true}' and jsonb_array_length(dn('own','list')->'list'->0->'jobs') = 1 and dn('own','free',jsonb_build_object('id',dr(2)))->>'error' = 'busy' and (dn('own','taken',jsonb_build_object('id',dr(2)))->>'ok')::boolean);
select ck('date: unknown', dn('own','free','{"id":"x"}')->>'error' = 'gone' and dn('own','drop')->>'error' = 'act'); reset role; select rings();
-- no answer for an hour
select ask(50, '0777654321'); update ccf_date_requests set created_at = now() - interval '61 minutes' where day = dd(50)::date; select ccf_date_settle(); select ck('date: after an hour it says looks free by itself, as before', (select status = 'free' and answered_by = 'auto' from ccf_date_requests where day = dd(50)::date));
set role anon; select ck('date: and stays open for the owner', dn('own','list')->'list'->0 @> '{"st":"free"}'); reset role;
-- a fault in the alert never stops a couple
alter table link_alert rename to link_alert_x; select ck('date: saved also when the alert fails', (ask(60, '0777654324')->>'ok')::boolean); alter table link_alert_x rename to link_alert; select rings();
