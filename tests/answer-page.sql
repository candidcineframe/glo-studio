\set ON_ERROR_STOP 1
create role anon; create role authenticated;
\i setup-answer-page.sql
\i setup-answer-page.sql
create function ck(n text,b boolean) returns void language plpgsql as $$begin if b is not true then raise exception 'FAILED: %',n; end if; raise notice 'ok: %',n; end$$;
create function no(q text,n text) returns void language plpgsql as $$begin execute q; raise exception 'FAILED: %',n; exception when insufficient_privilege then raise notice 'ok: %',n; end$$;
insert into glo_q_people(key,name,boss) values (repeat('a',32),'Owner',true),(repeat('b',32),'Nila',false),(repeat('c',32),'Arun',false);
insert into glo_q_items(id,who,ord,q) values ('o1','Owner',1,'{"en":"private","type":"text"}'),('n1','Nila',2,'{"en":"n","type":"text","boss":"we pay 900"}'),('r1','Arun',3,'{"en":"a","type":"text"}');
create function k(c text) returns text language sql as $$select repeat(c,32)$$;
set role anon;
select no('select * from glo_q_people','people closed'); select no('select * from glo_q_items','questions closed'); select no('select * from glo_q_answers','answers closed');
select ck('wrong link',glo_q(k('z'))='{"error":"link"}'); select ck('no link',glo_q(null)='{"error":"link"}'); select ck('short link',glo_q('a')='{"error":"link"}');
select ck('staff sees only the own questions',jsonb_array_length(glo_q(k('b'))->'items')=1 and glo_q(k('b'))->'items'->0->>'id'='n1');
select ck('owner note hidden from staff',glo_q(k('b'))::text not like '%900%'); select ck('owner sees the note',glo_q(k('a'))::text like '%900%');
select ck('staff get no links of others',glo_q(k('b'))->'people'='null' and glo_q(k('b'))::text not like '%'||k('c')||'%');
select ck('owner sees all',jsonb_array_length(glo_q(k('a'))->'items')=3); select ck('own link not repeated',glo_q(k('a'))::text not like '%'||k('a')||'%');
select ck('staff saves',glo_q(k('b'),'save','{"id":"n1","val":{"t":"yes"}}')->'items'->0->'a'->>'by'='Nila');
select ck('not for another person',glo_q(k('b'),'save','{"id":"r1","val":{"t":"x"}}')='{"error":"question"}');
select ck('not for the owner',glo_q(k('b'),'save','{"id":"o1","val":{"t":"x"}}')='{"error":"question"}');
select ck('owner answers for staff',glo_q(k('a'),'save','{"id":"n1","val":{"t":"no"}}')->'items'->1->'a'->>'by'='Owner');
select ck('older answer kept',glo_q(k('a'))->'items'->1->'old'->0->>'by'='Nila'); select ck('older answer not for staff',glo_q(k('b'))->'items'->0->'old'='null');
select ck('bad value',glo_q(k('b'),'save','{"id":"n1","val":"x"}')='{"error":"question"}');
select ck('too long',glo_q(k('b'),'save',jsonb_build_object('id','n1','val',jsonb_build_object('t',repeat('x',7000))))='{"error":"link"}');
select ck('staff cannot add',glo_q(k('b'),'add','{"who":"Nila","en":"x"}')='{"error":"owner only"}'); select ck('staff cannot remove',glo_q(k('b'),'remove','{"id":"n1"}')='{"error":"owner only"}');
select ck('owner adds',jsonb_array_length(glo_q(k('a'),'add','{"who":"Arun","en":"new one"}')->'items')=4); select ck('only for known people',glo_q(k('a'),'add','{"who":"Nobody","en":"x"}')='{"error":"text"}');
select ck('removed is gone for staff',(glo_q(k('a'),'remove','{"id":"n1"}')->>'boss')::boolean and glo_q(k('b'))->'items'='[]');
select ck('no answer to a removed one',glo_q(k('b'),'save','{"id":"n1","val":{"t":"x"}}')='{"error":"question"}');
select ck('put back with its answer',glo_q(k('a'),'back','{"id":"n1"}')->'items'->1->'a'->>'by'='Owner');
select ck('new person',glo_q(k('a'),'person','{"name":"Kavi"}')->'people'->2->>'name'='Kavi');
select ck('new link stops the old',(glo_q(k('a'),'newlink','{"name":"Nila"}')->>'boss')::boolean and glo_q(k('b'))='{"error":"link"}');
select ck('owner link cannot be changed this way',(glo_q(k('a'),'newlink','{"name":"Owner"}')->>'boss')::boolean and glo_q(k('a'))->>'name'='Owner');
select ck('unknown act',glo_q(k('a'),'x')='{"error":"unknown"}');
