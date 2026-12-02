-- GLO Studio v6b: Raju and Prakash (home logins) can save "Seen" in team chat.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run again.
create or replace function public.can_read(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when public.my_staff() is null then true else
    p like 'co/ccf/jobs/%' or p like 'co/ccf/drives/%' or p like 'co/ccf/cfg/%'
    or p like 'co/ccf/pay/' || public.my_staff() || '/%'
    or p like 'co/ccf/chat/all~%' or p like 'co/ccf/chat/job~%'
    or (p like 'co/ccf/chat/dm~%' and p like '%~' || public.my_staff() || '~%')
    or p like 'co/ccf/presence/%' or p like 'co/ccf/reads/%'
    or p like 'co/gd/plan/%' or p like 'co/gd/plantick/%' end;
$$;
create or replace function public.can_write(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when public.my_staff() is null then true else
    p like 'co/ccf/jobs/%' or p like 'co/ccf/drives/%'
    or p like 'co/ccf/chat/all~%' or p like 'co/ccf/chat/job~%'
    or (p like 'co/ccf/chat/dm~%' and p like '%~' || public.my_staff() || '~%')
    or p like 'co/ccf/presence/' || public.my_staff() || '~%'
    or p = 'co/ccf/reads/' || public.my_staff()
    or p like 'co/gd/plantick/%' end;
$$;
