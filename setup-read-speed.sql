-- Faster reading of the lists (25 Dec 2026). Vasanth pastes it into the Supabase SQL editor. Needs setup-read-limits.sql first.
-- The rule stays the same word for word: who may read what does not change.
-- can_read(path) is yes for every line unless the signed-in address is on the crew list (my_staff()). Until now the server looked that up again
-- for each line; now it looks once for the whole list, and asks can_read only for a crew sign-in. Tested by tests/limits.sh.
alter policy "read allowed" on public.docs
  using (((select public.my_staff()) is null or public.can_read(path)) and (not public._is_private(path) or public._can_see(path, data, (select public.pin_who()))));

-- Way back:
-- alter policy "read allowed" on public.docs using (public.can_read(path) and (not public._is_private(path) or public._can_see(path, data, (select public.pin_who()))));
