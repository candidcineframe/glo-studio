-- Swipe to reply. Runs inside tests/staff-link.sql
reset role; update link_phones set off = false, pin_at = now();
\i undo-swipe-reply.sql
select sub('a'); set role anon;
select sl('a','say','{"id":"srep001","ch":"all~gd","text":"Glass or  no glass?"}'), sl('b','say','{"id":"srep002","ch":"all~gd","text":"With glass","re":{"id":"all~gd~srep001"}}');
select ck('reply: before the script nothing is offered, the message still goes', sl('a','load')->>'reply' is null and dt('co/ccf/chat/all~gd~srep002')->>'text' = 'With glass' and dt('co/ccf/chat/all~gd~srep002')->'re' is null);
reset role; insert into docs(path, coll, data) values ('co/ccf/chat/all~gd~srepbk','co/ccf/chat','{"ch":"all~gd","from":"vasanth","text":"From GLO Books","ts":"2026-01-02T00:00:00.000Z","re":{"id":"all~gd~srep001","from":"a","text":"Glass"}}'); set role anon;
select sl('a','load'); reset role;
\i setup-swipe-reply.sql
\i setup-swipe-reply.sql
create function srm(w text, i text) returns jsonb language sql as $$ select x from jsonb_array_elements(sl(w,'load')->'chat') x where x->>'id' = i $$; set role anon;
select ck('reply: offered, an answer from GLO Books shows its quote', sl('a','load')->>'reply' = 'true' and srm('b','all~gd~srepbk')->'re'->>'text' = 'Glass');
select sl('b','say','{"id":"srep003","ch":"all~gd","text":"With glass","re":{"id":"all~gd~srep001","from":"vasanth","text":"made up words"}}');
select ck('reply: the server writes the quote itself', srm('a','all~gd~srep003')->'re' = '{"id":"all~gd~srep001","from":"a","text":"Glass or no glass?"}');
select sl('a','say',jsonb_build_object('id','srep004','ch','dm~a~vasanth','img',im())), sl('own','say','{"co":"gd","id":"srep005","ch":"dm~a~vasanth","text":"Nice","re":{"id":"dm~a~vasanth~srep004"}}');
select ck('reply: a photo is named, not copied', srm('a','dm~a~vasanth~srep005')->'re' = '{"id":"dm~a~vasanth~srep004","from":"a","text":"","k":"photo"}');
select sl('b','say','{"id":"srep006","ch":"all~gd","text":"x","re":{"id":"dm~a~vasanth~srep005"}}'), sl('b','say','{"id":"srep007","ch":"all~gd","text":"y","re":{"id":"all~gd~nothere"}}'), sl('b','say','{"id":"srep008","ch":"all~gd","text":"z","re":"all~gd~srep001"}');
select ck('reply: nothing leaks from another chat, a wrong one is left out', dt('co/ccf/chat/all~gd~srep006') @> '{"text":"x"}' and dt('co/ccf/chat/all~gd~srep006')->'re' is null and dt('co/ccf/chat/all~gd~srep007') @> '{"text":"y"}' and dt('co/ccf/chat/all~gd~srep007')->'re' is null and dt('co/ccf/chat/all~gd~srep008') @> '{"text":"z"}');
reset role; delete from docs where path like '%~srep0__' or path like '%~srepbk'; delete from link_push; delete from link_alert;
