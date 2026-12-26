-- Customer feedback rings on Vasanth's phone. NOT on the live database until Vasanth runs it.
-- First: deploy supabase/functions/staff-alert (it knows the words for feedback), then the newest setup-staff-link.sql (it shows feedback in Vasanth's app). Then this script.
-- A new record in co/gd/feedback -> one line in link_alert -> staff-alert sends it. staff_alert('take') gives every kind it does not know only to the owner of that company, so no staff phone rings.
-- The alert says only "New customer feedback" or "3 stars or less". Never the customer's name or number, and never what they wrote: that is in the app, behind the PIN.
-- Its own trigger, so the shared ones of setup-staff-alerts.sql stay as they are. A fault here can never stop a customer from sending feedback. Safe to run twice.
-- Undo: drop trigger "feedback alert" on public.docs; drop function public._sl_fbalert();
create or replace function public._sl_fbalert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.link_push) or coalesce(new.data->>'ts', '') < public._sl_iso(now() - interval '2 hours') then return null; end if;   -- old records, for example a backup that is put back
  insert into public.link_alert(id, co, k, ch, imp) values (md5(new.path), 'gd', 'feedback', regexp_replace(new.path, '^.*/', ''), coalesce(new.data->>'stars', '') in ('1', '2', '3')) on conflict (id) do nothing;
  perform public._sl_wake(); return null;
exception when others then raise warning 'feedback alert: %', sqlerrm; return null;
end $$;
revoke all on function public._sl_fbalert() from public, anon, authenticated;
drop trigger if exists "feedback alert" on public.docs;
create trigger "feedback alert" after insert on public.docs for each row when (new.coll = 'co/gd/feedback') execute function public._sl_fbalert();
