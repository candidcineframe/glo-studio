-- GLO Books · Claude talks with the customer on the iPad: the day's money book (27 Dec 2026). Run in the Supabase SQL editor (empty the box first). Safe to run twice.
-- Adds ONE function. It changes no table, no rule and no record. HANDOVER.md, rule 36.
-- The server function ipad-talk may read the records but not write any. This lets it write exactly one: co/gd/live/ipadtalk (money used today, number of answers, last error, questions Claude could not answer).
-- p_rev = the number the server read before; if somebody wrote in between, nothing is changed and it answers false, so no answer goes uncounted.
-- Only the server may call it: not the iPad, not the staff, not the website.
-- Undo: drop function public.ipad_talk_keep(jsonb, int); delete from public.docs where path = 'co/gd/live/ipadtalk';
create or replace function public.ipad_talk_keep(p_data jsonb, p_rev int) returns boolean
language plpgsql security definer set search_path = public as $$
declare at text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text) > 30000 then return false; end if;
  if p_rev is null then
    insert into docs(path, coll, data, ts, updated_at) values ('co/gd/live/ipadtalk', 'co/gd/live', p_data, at, now()) on conflict (path) do nothing;
  else
    update docs set data = p_data, ts = at, updated_at = now() where path = 'co/gd/live/ipadtalk' and data->>'rev' = p_rev::text;
  end if;
  return found;
end $$;
revoke all on function public.ipad_talk_keep(jsonb, int) from public, anon, authenticated;
grant execute on function public.ipad_talk_keep(jsonb, int) to service_role;
