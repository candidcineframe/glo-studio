-- "Claude needs you" (setup-staff-claude.sql). Runs inside tests/staff-link.sql, after the calls.
\i setup-staff-claude.sql
\i setup-staff-claude.sql
create function cn(w text, act text, a jsonb default '{}') returns jsonb language sql as $$ select claude_need((select tok from tk where who = w), act, a) $$;
select rings(); set role anon;
select ck('claude: no phone can ask in its name or open the table', fails($$select claude_needs('x','https://claude.ai/')$$) and fails('select * from link_need'));
set role authenticated; select ck('claude: nor a studio computer', fails($$select claude_needs('x','https://claude.ai/')$$) and fails($$select claude_need('x','list')$$));
set role service_role; select ck('claude: only a link to claude.ai, and a short text', claude_needs('x','https://bad.example/')->>'error' = 'link' and claude_needs('x','https://claude.ai.bad.example/')->>'error' = 'link' and claude_needs('x','javascript:alert(1)')->>'error' = 'link' and claude_needs(' ','https://claude.ai/')->>'error' = 'text' and claude_needs(repeat('x',401),'https://claude.ai/')->>'error' = 'text');
select ck('claude: asks', (claude_needs('May it go live?','https://claude.ai/code/x_1')->>'ok')::boolean); reset role;
select ck('claude: only the owner is rung, once', rings() = 'claude:gd:own:'); 
select ck('claude: the alert has not the question', not exists (select 1 from link_alert a where to_jsonb(a)::text like '%go live%'));
set role service_role; select claude_needs('May it go live?','https://claude.ai/code/x_1'); reset role; select ck('claude: the same question does not ring twice', rings() = '' and (select count(*) from link_need) = 1);
set role anon; select ck('claude: the owner reads it, the staff do not', cn('own','list')->'list'->0 @> '{"text":"May it go live?","link":"https://claude.ai/code/x_1"}' and cn('a','list')->>'error' = 'who' and cn('c1','list')->>'error' = 'who' and cn('none','list')->>'error' = 'phone' and cn('a','done','{}')->>'error' = 'who');
reset role; update link_phones set pin_at = now() - interval '19 hours' where sid = 'owner'; set role anon; select ck('claude: not without the PIN', cn('own','list')->>'error' = 'pin'); reset role; update link_phones set pin_at = now();
create temp table nid as select id from link_need; grant select on nid to anon; set role anon; select ck('claude: done', cn('own','done',jsonb_build_object('id',(select id from nid)))->'list' = '[]'); 
set role service_role; select claude_needs('Question '||i,'https://claude.ai/') from generate_series(1,5) i; select ck('claude: not more than six an hour', claude_needs('One more','https://claude.ai/')->>'error' = 'many'); reset role; select rings();
