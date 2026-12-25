-- DRAFT, NOT on the live database (25 Dec 2026). Only Vasanth decides when it runs. Tested by tests/chat-private.sh on a throwaway database.
-- Likes and documents of a private chat can be opened only by the two people in it and the owner, like its messages already are.
-- Before: setup-read-limits.sql and setup-staff-link.sql. Put the app version with the chat in the names live FIRST, then run this. Safe to run twice.
--   co/ccf/likes/<chat>~<person>        likes of one person in one chat: only that person changes them
--   co/<gd|ccf>/linkfile/<chat>~<id>    a document sent from a computer, same name as its message
--   co/<gd|ccf>/linkfile/<id>           from a phone (setup-staff-link.sql): opens for whoever may read its message (which ends in ~<id>), or for a story.
--                                       With no message or story left only the owner can open it. The files phones already sent need no move.
-- Messages and documents of teams and jobs stay as they are. It only adds limits: no other rule or function is changed.
-- The reading account digi_reader is not touched: it reads all chats today.
create or replace function public._chat_side(p text, w text, p_write boolean default false) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when split_part(w, '|', 1) = 'owner' then true
    when split_part(w, '|', 2) = '' then false
    when p like 'co/ccf/likes/%' then
      (not p_write or regexp_replace(n, '^.*~', '') = split_part(w, '|', 2)) and (n not like 'dm~%' or split_part(w, '|', 2) in (split_part(n, '~', 2), split_part(n, '~', 3)))
    when n like 'dm~%' then split_part(w, '|', 2) in (split_part(n, '~', 2), split_part(n, '~', 3))
    when n ~ '^(all|job)~' then true
    when p_write then false
    else exists (select 1 from public.docs s where s.path = replace(p, '/linkfile/', '/story/'))
      or exists (select 1 from public.docs m where m.coll = 'co/ccf/chat' and right(m.path, length(n) + 1) = '~' || n
        and (m.path not like 'co/ccf/chat/dm~%' or split_part(w, '|', 2) in (split_part(m.path, '~', 2), split_part(m.path, '~', 3)))) end
  from (select regexp_replace(p, '^.*/', '') n) x $$;
revoke all on function public._chat_side(text, text, boolean) from public, anon;
grant execute on function public._chat_side(text, text, boolean) to authenticated;

drop policy if exists "chat side read" on public.docs; drop policy if exists "chat side add" on public.docs;
drop policy if exists "chat side change" on public.docs; drop policy if exists "chat side remove" on public.docs;
create policy "chat side read" on public.docs as restrictive for select to authenticated
  using (case when path ~ '^co/((gd|ccf)/linkfile|ccf/likes)/' then public._chat_side(path, (select public.pin_who())) else true end);
create policy "chat side add" on public.docs as restrictive for insert to authenticated
  with check (case when path ~ '^co/((gd|ccf)/linkfile|ccf/likes)/' then public._chat_side(path, (select public.pin_who()), true) else true end);
-- changing and removing files is the owner's already (setup-staff-link.sql)
create policy "chat side change" on public.docs as restrictive for update to authenticated
  using (case when path like 'co/ccf/likes/%' then public._chat_side(path, (select public.pin_who()), true) else true end)
  with check (case when path like 'co/ccf/likes/%' then public._chat_side(path, (select public.pin_who()), true) else true end);
create policy "chat side remove" on public.docs as restrictive for delete to authenticated
  using (case when path like 'co/ccf/likes/%' then public._chat_side(path, (select public.pin_who()), true) else true end);

/* Way back:
drop policy "chat side read" on public.docs; drop policy "chat side add" on public.docs; drop policy "chat side change" on public.docs; drop policy "chat side remove" on public.docs;
drop function public._chat_side(text, text, boolean); */
