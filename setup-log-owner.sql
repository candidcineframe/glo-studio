-- GLO Books: the activity log opens for the owner on every computer, also on a shop computer
-- that is signed in with the studio's login, as long as the owner's own PIN is the one in use.
-- Before: only the owner's own email could read it, so on a shop computer the list came back empty.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run again. Needs setup-v4.sql and setup-read-limits.sql.
-- Only reading changes. Writing stays as it is; clearing old lines still needs the owner's own email.
drop policy if exists "owner reads log" on public.activity_log;
create policy "owner reads log" on public.activity_log for select to authenticated
  using (split_part((select public.pin_who()), '|', 1) = 'owner');

/* old rule (undo):
drop policy "owner reads log" on public.activity_log;
create policy "owner reads log" on public.activity_log for select to authenticated using (lower(auth.jwt()->>'email') = 'vasanthan@msn.com');
*/
