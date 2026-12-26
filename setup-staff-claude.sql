-- Staff link: "Claude needs you". NOT on the live database until Vasanth runs it.
-- First: setup-staff-link.sql (live), the new setup-staff-alerts.sql (it knows this alert), and staff-alert deployed again. Then this script.
-- What it does: when Claude can't go on without Vasanth, it leaves one short question here with claude_needs(). Vasanth's own phones get an alert
-- ("Claude needs you", never the question itself); behind the PIN the app shows the question, reads it aloud, and opens the talk with Claude.
-- Claude can only leave a question. An answer is given in the talk itself, so nothing here can do or approve anything.
-- Only the owner sees it; nobody on the staff. Changes no existing table or rule. Safe to run twice.
-- Undo: drop function public.claude_need(text, text, jsonb), public.claude_needs(text, text); drop table public.link_need;
create table if not exists public.link_need (id text primary key, at timestamptz not null default now(), text text not null, link text not null, done_at timestamptz);
alter table public.link_need enable row level security; revoke all on public.link_need from public, anon, authenticated;

-- for Claude (through the database connection only, no phone or computer of the studio can call it): one question, and where to talk about it
create or replace function public.claude_needs(p_text text, p_link text) returns jsonb language plpgsql security definer set search_path = public as $$
declare nid text; old text;
begin
  if length(btrim(coalesce(p_text, ''))) not between 1 and 400 then return '{"ok":false,"error":"text"}'; end if;
  if coalesce(p_link, '') !~ '^https://claude\.ai/[A-Za-z0-9_/?=&%#.-]*$' then return '{"ok":false,"error":"link"}'; end if;
  perform pg_advisory_xact_lock(hashtextextended('claude_needs', 0));
  delete from public.link_need where at < now() - interval '30 days';
  select id into old from public.link_need where done_at is null and text = btrim(p_text) limit 1; if old is not null then return jsonb_build_object('ok', true, 'id', old); end if;   -- the same question does not ring twice
  if (select count(*) from public.link_need where at > now() - interval '1 hour') >= 6 then return '{"ok":false,"error":"many"}'; end if;
  nid := public._sl_id('need');
  insert into public.link_need(id, text, link) values (nid, btrim(p_text), p_link);
  insert into public.link_alert(id, co, k, who, ch) values (nid, 'gd', 'claude', '', '') on conflict (id) do nothing; perform public._sl_wake();
  return jsonb_build_object('ok', true, 'id', nid);
end $$;

-- for Vasanth's phone: the open questions, and "Done". Same phone secret and same PIN rule as staff_link().
create or replace function public.claude_need(p_token text, p_act text, p_arg jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public as $$
declare ph public.link_phones; r text;
begin
  select * into ph from public.link_phones where token_hash = public._sl_hash(coalesce(p_token, '')) and not off;
  if ph.id is null then return '{"ok":false,"error":"phone"}'; end if;
  if ph.pin_at is null or ph.pin_at < now() - interval '18 hours' or exists (select 1 from public.staff_pins s where s.co = ph.co and s.sid = ph.sid and s.must_change) then return '{"ok":false,"error":"pin"}'; end if;
  select role into r from public._sl_people(ph.co) where id = ph.sid; if r is distinct from 'owner' then return '{"ok":false,"error":"who"}'; end if;
  if p_act = 'done' then update public.link_need set done_at = now() where id = coalesce(p_arg->>'id', '') and done_at is null;
  elsif p_act <> 'list' then return '{"ok":false,"error":"act"}'; end if;
  return jsonb_build_object('ok', true, 'list', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'ts', public._sl_iso(at), 'text', text, 'link', link) order by at desc) from public.link_need where done_at is null), '[]'));
end $$;
revoke all on function public.claude_needs(text, text), public.claude_need(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.claude_need(text, text, jsonb) to anon;
grant execute on function public.claude_needs(text, text) to service_role;
