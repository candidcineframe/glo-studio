-- The way back for the staff link: takes setup-staff-link.sql and setup-staff-alerts.sql off the database again.
-- Messages, clock-ins, leave, stories and files stay in docs. Phones have to be joined again with a new code if the staff link comes back.
-- Files and private records sent from phones: the rules that close them stay, so nothing private opens up by going back.
begin;
drop trigger if exists "staff alert" on public.docs; drop trigger if exists "feedback alert" on public.docs;
do $$ declare f text; begin
  for f in select oid::regprocedure::text from pg_proc where pronamespace = 'public'::regnamespace and (proname like '\_sl\_%' or proname in ('staff_link', 'staff_link_code', 'staff_alert')) loop execute 'drop function ' || f || ' cascade'; end loop; end $$;
drop table if exists public.link_phones, public.link_codes, public.link_tries, public.link_chat, public.link_push, public.link_alert, public.link_keys;
commit;
