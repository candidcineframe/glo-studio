-- Answer page (answers.html): open questions of the owner to the staff, answered on one web page.
-- Asked by Vasanth, 1 Jan 2027. Only adds things; changes no stock, price or bill. Safe to run twice. Test: tests/answer-page.sh
-- Every person has an own secret link (?k=KEY). A person gets only the questions with their own name. The owner's link gets all of them,
-- who answered what and when, and the links of the others. The questions live in the database, never in this public code.

create table if not exists public.glo_q_people (
  key text primary key default replace(gen_random_uuid()::text, '-', ''),
  name text not null unique,
  boss boolean not null default false,
  lang text not null default 'en',
  off_at timestamptz                          -- link switched off
);
create table if not exists public.glo_q_items (
  id text primary key,
  who text not null,                          -- name in glo_q_people
  ord int not null default 100,
  q jsonb not null,                           -- {g,en,ta,hen,hta,type:choice|fields|text,opts,fields,boss}; "boss" goes to the owner only
  off_at timestamptz                          -- taken off the page, can be put back
);
create table if not exists public.glo_q_answers (  -- every save stays, the newest one counts
  n bigint generated always as identity primary key,
  item text not null references public.glo_q_items(id) on delete cascade,
  val jsonb not null,
  by_name text not null,
  at timestamptz not null default now()
);
create index if not exists glo_q_answers_item on public.glo_q_answers(item, n desc);
alter table public.glo_q_people enable row level security;   -- no policies: only the function below reaches these tables
alter table public.glo_q_items enable row level security;
alter table public.glo_q_answers enable row level security;
revoke all on public.glo_q_people, public.glo_q_items, public.glo_q_answers from public, anon, authenticated;

-- act: open | save {id,val} ; owner's link only: add {who,en} | remove {id} | back {id} | person {name} | newlink {name}
create or replace function public.glo_q(p_key text, act text default 'open', p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.glo_q_people; it public.glo_q_items; t text;
begin
  if coalesce(length(p_key), 0) <> 32 or length(coalesce(p, '{}')::text) > 6000 then return jsonb_build_object('error', 'link'); end if;
  select * into me from public.glo_q_people where key = p_key and off_at is null;
  if me.key is null then return jsonb_build_object('error', 'link'); end if;
  if act = 'save' then
    select * into it from public.glo_q_items where id = p->>'id' and off_at is null and (me.boss or who = me.name);
    if it.id is null or jsonb_typeof(p->'val') is distinct from 'object' then return jsonb_build_object('error', 'question'); end if;
    if (select count(*) from public.glo_q_answers where at > now() - interval '1 day') >= 2000 then return jsonb_build_object('error', 'busy'); end if;
    insert into public.glo_q_answers(item, val, by_name) values (it.id, p->'val', me.name);
  elsif act <> 'open' then
    if not me.boss then return jsonb_build_object('error', 'owner only'); end if;
    if act = 'add' then
      t := left(trim(coalesce(p->>'en', '')), 600);
      if t = '' or not exists (select 1 from public.glo_q_people where name = p->>'who') then return jsonb_build_object('error', 'text'); end if;
      insert into public.glo_q_items(id, who, ord, q) values ('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12), p->>'who', 500,
        jsonb_build_object('en', t, 'type', 'text'));
    elsif act = 'remove' then update public.glo_q_items set off_at = now() where id = p->>'id' and off_at is null;
    elsif act = 'back' then update public.glo_q_items set off_at = null where id = p->>'id';
    elsif act = 'person' then
      t := left(trim(coalesce(p->>'name', '')), 40);
      if t = '' then return jsonb_build_object('error', 'text'); end if;
      insert into public.glo_q_people(name) values (t) on conflict (name) do nothing;
    elsif act = 'newlink' then                 -- the old link stops at once
      update public.glo_q_people set key = replace(gen_random_uuid()::text, '-', ''), off_at = null where name = p->>'name' and not boss;
    else return jsonb_build_object('error', 'unknown'); end if;
  end if;
  return jsonb_build_object('name', me.name, 'boss', me.boss, 'lang', me.lang,
    'people', case when me.boss then (select jsonb_agg(jsonb_build_object('name', x.name, 'key', case when x.boss then null else x.key end, 'boss', x.boss) order by x.boss desc, x.name) from public.glo_q_people x) end,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'who', i.who, 'off', i.off_at is not null, 'q', case when me.boss then i.q else i.q - 'boss' end,
        'a', (select jsonb_build_object('val', a.val, 'by', a.by_name, 'at', a.at) from public.glo_q_answers a where a.item = i.id order by a.n desc limit 1),
        'old', case when me.boss then (select jsonb_agg(jsonb_build_object('val', a.val, 'by', a.by_name, 'at', a.at) order by a.n desc) from (select * from public.glo_q_answers z where z.item = i.id order by z.n desc offset 1 limit 10) a) end)
      order by i.ord, i.id), '[]') from public.glo_q_items i where me.boss or (i.who = me.name and i.off_at is null)));
end $$;
revoke all on function public.glo_q(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.glo_q(text, text, jsonb) to anon, authenticated;

select 'ready: ' || count(*) || ' of 1 function' as result from pg_proc where proname = 'glo_q' and pronamespace = 'public'::regnamespace;

/* undo (the answers are lost):
drop function public.glo_q(text, text, jsonb);
drop table public.glo_q_answers, public.glo_q_items, public.glo_q_people;
*/
