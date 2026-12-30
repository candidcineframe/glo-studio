-- App improvements: one chat of both companies, off until ticked, silent, and readable for Claude alone. Runs inside tests/staff-link.sql
reset role; update link_phones set off = false, pin_at = now(); delete from link_push; delete from link_alert;
\i setup-app-chat.sql
\i setup-app-chat.sql
insert into docs(path, coll, data) values ('co/gd/cfg/settings','co/gd/cfg','{}') on conflict do nothing; update docs set data = data - 'appsChat' where path = 'co/gd/cfg/settings'; set role anon;
select ck('app chat: off until ticked', sl('a','say','{"id":"apps000","ch":"all~apps","text":"x"}')->>'error' = 'ch' and sl('a','read','{"ch":"all~apps"}')->>'error' = 'ch' and sl('a','load')->'apps' = 'null');
reset role; update docs set data = data || '{"appsChat":true}' where path = 'co/gd/cfg/settings'; select sub('own'); select sub('c1'); select sub('a');
create function apn(p text) returns int language sql as $$ select count(*)::int from jsonb_array_elements(sl(p,'load')->'chat') x where x->>'ch' = 'all~apps' $$;
set role anon;
select sl('a','say','{"id":"apps001","ch":"all~apps","text":"Counter is slow","imp":true}'), sl('c1','say','{"id":"apps002","ch":"all~apps","text":"Shoot page","file":{"name":"list.txt","data":"data:application/octet-stream;base64,QUJD"}}'), sl('a','say',jsonb_build_object('id','apps003','ch','all~apps','img',im()));
select ck('app chat: both companies read it, with names', apn('a') = 3 and apn('b') = 3 and apn('c1') = 3 and apn('own') = 3 and sl('b','load')->'apps' @> '{"c1":"Crew One","a":"Anu"}' and sl('c1','load')->'apps' @> '{"a":"Anu"}');
select ck('app chat: photo and file open across the companies', sl('a','media','{"kind":"chat","mid":"all~apps~apps002"}')->>'data' like '%QUJD' and sl('c1','media','{"kind":"chat","mid":"all~apps~apps003"}')->>'data' = im());
select ck('app chat: other chats stay apart', sl('a','say','{"id":"apps004","ch":"all~ccf","text":"x"}')->>'error' = 'ch' and sl('a','say','{"id":"apps005","ch":"dm~a~c1","text":"x"}')->>'error' = 'ch' and sl('c1','load')->'chat' @> '[{"ch":"all~gd"}]' is false);
select ck('app chat: no voice, read mark works', sl('a','say','{"id":"apps006","ch":"all~apps","aud":"data:audio/mp4;base64,AAAA"}')->>'error' = 'ch' and sl('b','read','{"ch":"all~apps"}') @> '{"ok":true}');
select ck('app chat: delete own only, the file goes too', sl('a','unsay','{"id":"apps007","mid":"all~apps~apps002"}')->>'error' = 'gone' and sl('own','unsay','{"co":"gd","id":"apps008","mid":"all~apps~apps002"}') @> '{"ok":true}' and dt('co/ccf/linkfile/apps002') is null and apn('c1') = 2);
select ck('app chat: a phone cannot use Claude''s reading', fails('select apps_chat()') and fails('select * from link_apps')); set role authenticated;
select ck('app chat: a studio device cannot either', fails('select apps_chat()') and fails('select * from link_apps')); reset role;
select ck('app chat: nobody''s phone rings, others still do', not exists (select 1 from link_alert where ch = 'all~apps') and dt('co/ccf/chat/all~apps~apps001')->>'imp' is null);
select sl('a','say','{"id":"apps009","ch":"dm~a~vasanth","text":"private to the owner"}');
select ck('app chat: a private message still rings', exists (select 1 from link_alert where ch = 'dm~a~vasanth'));
create temp table apr as select apps_chat() r;
select ck('app chat: Claude gets this chat only, no picture data', (select jsonb_array_length(r->'new') = 2 and r->'new'->0 @> '{"who":"Anu","co":"gd","text":"Counter is slow","photo":false}' and r->'new'->1 @> '{"photo":true}' and r::text !~ 'private to the owner|base64' from apr));
select ck('app chat: not lost before the list is given', (select jsonb_array_length(apps_chat()->'new') = 2));
select ck('app chat: after the list only what is new', jsonb_array_length(apps_chat((select r->>'last' from apr))->'new') = 0 and jsonb_array_length(apps_chat('2020-01-01T00:00:00.000Z')->'new') = 0 and apps_chat('x')->>'error' = 'time');
\i undo-app-chat.sql
select ck('app chat: the way back', to_regprocedure('_sl_apps()') is null and to_regclass('link_apps') is null and sl('a','say','{"id":"apps010","ch":"all~apps","text":"x"}')->>'error' = 'ch' and sl('a','load') @> '{"ok":true}' and dt('co/ccf/chat/all~apps~apps001') is not null);
\i setup-app-chat.sql
delete from docs where data->>'ch' = 'all~apps' or path like '%apps009'; delete from link_push; delete from link_alert; delete from link_apps;
