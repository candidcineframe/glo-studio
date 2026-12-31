-- Order from the suppliers on the staff phone. Runs at the end of tests/staff-link.sql (people there: owner, monisha, zambra, sagithyan, dilukshan, m = accounts)
reset role; insert into docs(path, coll, data) values ('co/gd/cfg/settings','co/gd/cfg','{}') on conflict do nothing;
update docs set data = data || '{"studio":"Test shop","outWho":["dilukshan","monisha"]}' where path = 'co/gd/cfg/settings';
insert into docs(path, coll, data) values ('co/gd/cfg/suppliers','co/gd/cfg','{"list":[{"id":"s1","name":"Paper man","phone":"0771"},{"id":"s2","name":"Frame man","frame":true,"wa":"0772"}]}'), ('co/gd/cfg/materials','co/gd/cfg','{"list":[{"id":"g1","name":"Glass frame 8×12","cost":900}]}')
  on conflict (path) do update set data = excluded.data;
insert into docs(path, coll, data) values ('co/gd/orders/so1','co/gd/orders','{"no":"GD-1","name":"Secret Customer","phone":"0779999999","total":5000,"status":"progress","ts":"2027-01-01","frame":{"model":"SP1","supplier":"s1"},"ext":[{"id":"e1","kind":"frame","what":"Glass 8×12","qty":2,"sup":"s1","st":"todo","auto":true},{"id":"e2","what":"Mug","sup":"stock","st":"got"},{"id":"e3","what":"Mug","sup":"s1","st":"todo"}],"log":[]}'),
  ('co/gd/orders/so2','co/gd/orders','{"no":"GD-2","status":"cancelled","ext":[{"id":"e1","what":"No","sup":"s1","st":"todo"}]}') on conflict (path) do update set data = excluded.data;
insert into link_phones(token_hash, co, sid, lang, pin_at) select _sl_hash('ord' || s), 'gd', s, 'en', now() from unnest(array['owner','dilukshan','zambra','m']) s; delete from staff_pins where sid in ('dilukshan','zambra','m','owner') and co = 'gd';
\i setup-staff-orders.sql
\i setup-staff-orders.sql
create function so(w text, act text, a jsonb default '{}') returns jsonb language sql as $$ select staff_order('ord' || w, act, a) $$;
set role anon;
select ck('orders: shut until the new stock way is on', so('dilukshan','list')->>'error' = 'shut' and so('owner','list')->>'error' = 'shut'); reset role;
update docs set data = data || '{"stk":{"on":true}}' where path = 'co/gd/cfg/settings'; set role anon;
select ck('orders: ticked people, owner and accounts may, others not, a wrong phone not', so('dilukshan','list')->>'ok' = 'true' and so('owner','list')->>'ok' = 'true' and so('m','list')->>'ok' = 'true' and so('zambra','list')->>'error' = 'shut' and so('nobody','list')->>'error' = 'phone');
select ck('orders: only parts that wait, nothing cancelled or from our stock', jsonb_array_length(so('dilukshan','list')->'items') = 2 and so('dilukshan','list')->'items'->0->>'k' = 'so1|e1' and so('dilukshan','list')->'items'->0->'fr'->>'model' = 'SP1');
select ck('orders: no customer name, phone number or price', so('dilukshan','list')::text !~ 'Secret|0779999999|5000|900');
select ck('orders: extra for the shelf added once', jsonb_array_length(so('dilukshan','add','{"id":"extra00001","sup":"s2","lines":[{"mat":"g1","bord":" sp  9 ","qty":"5"},{"text":"New thing","qty":1}]}')->'items') = 4 and jsonb_array_length(so('dilukshan','add','{"id":"extra00001","sup":"s2","lines":[{"mat":"g1","bord":"sp 9","qty":5},{"text":"New thing","qty":1}]}')->'items') = 4);
select ck('orders: same record as in GLO Books', dt('co/gd/moves/extra000011') @> '{"type":"shelf","smat":"g1","text":"Glass frame 8×12","bord":"SP 9","qty":5,"sup":"s2","st":"todo","by":"dilukshan"}' and dt('co/gd/moves/extra000012')->>'smat' is null);
select ck('orders: wrong extras refused', so('dilukshan','add','{"id":"extra00002","sup":"s2","lines":[{"mat":"nope","qty":1}]}')->>'error' = 'item' and so('dilukshan','add','{"id":"extra00002","sup":"s2","lines":[{"mat":"g1","qty":0}]}')->>'error' = 'qty' and so('dilukshan','add','{"id":"extra00002","sup":"x","lines":[]}')->>'error' = 'sup');
select so('dilukshan','sup','{"sup":"s2","keys":["so1|e1"]}');
select ck('orders: another supplier, frame details follow', dt('co/gd/orders/so1')->'ext'->0->>'sup' = 's2' and dt('co/gd/orders/so1')->'frame'->>'supplier' = 's2' and dt('co/gd/orders/so1')->'ext'->0->>'auto' is null and dt('co/gd/orders/so1')->'ext'->0->>'st' = 'todo');
select ck('orders: phone alone is not enough', so('dilukshan','place','{"sup":"s2","how":"phone","keys":["so1|e1"]}')->>'error' = 'how');
select ck('orders: placed, bill part and extra together', so('dilukshan','place','{"sup":"s2","how":"wa","note":"called too","keys":["so1|e1","shelf:extra000011","so1|e2"]}')->>'n' = '2');
select ck('orders: written like in GLO Books', dt('co/gd/orders/so1')->'ext'->0 @> '{"st":"ordered","ordBy":"dilukshan","how":"wa","ordNote":"called too","qty":2}' and dt('co/gd/orders/so1')->'ext'->1->>'st' = 'got' and dt('co/gd/orders/so1')->'ext'->2->>'st' = 'todo' and dt('co/gd/moves/extra000011')->>'st' = 'ordered' and dt('co/gd/orders/so1')->>'name' = 'Secret Customer' and jsonb_array_length(dt('co/gd/orders/so1')->'log') = 2);
select ck('orders: twice does nothing', so('m','place','{"sup":"s2","how":"wa","keys":["so1|e1"]}')->>'error' = 'gone' and dt('co/gd/orders/so1')->'ext'->0->>'ordBy' = 'dilukshan');
select so('dilukshan','drop','{"id":"extra000011"}'), so('dilukshan','drop','{"id":"extra000012"}');
select ck('orders: only what is not ordered can be taken off', dt('co/gd/moves/extra000011')->>'st' = 'ordered' and dt('co/gd/moves/extra000012')->>'st' = 'off'); reset role;
update link_phones set pin_at = now() - interval '19 hours' where sid = 'dilukshan'; set role anon; select ck('orders: PIN again after 18 hours', so('dilukshan','list')->>'error' = 'pin');
select ck('orders: helpers closed', not has_function_privilege('anon','public._sl_ordlist()','execute') and not has_function_privilege('authenticated','public.staff_order(text,text,jsonb)','execute')); reset role;
