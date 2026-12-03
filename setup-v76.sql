-- v7.6 · vendor photo links + enquiries (Share our details). Safe to run again.

-- 1. Each gallery photo gets a sorted section (deco, makeup, aari, cake, hall, people) from the AI.
alter table public.gallery_item add column if not exists tag text;

-- 2. Vendors kept apart from the client's settings, so the couple never sees vendor links or phone numbers.
alter table public.gallery add column if not exists vendors jsonb not null default '[]'::jsonb;

-- 3. What a vendor's link can open: only their own copied photos, nothing else.
create or replace function public.vendor_open(p_v text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.gallery; v jsonb;
begin
  if p_v is null or length(p_v) < 16 then return null; end if;
  select g.* into r from public.gallery g where g.vendors @> jsonb_build_array(jsonb_build_object('id', p_v)) limit 1;
  if not found then return null; end if;
  select x into v from jsonb_array_elements(r.vendors) x where x->>'id' = p_v limit 1;
  if v is null or coalesce((v->>'off')::boolean, false) then return null; end if;
  return jsonb_build_object('title', r.title, 'name', v->>'name', 'label', v->>'label',
                            'files', coalesce(v->'files', '[]'::jsonb), 'ts', v->>'sent', 'ig', v->>'ig');
end $$;
revoke all on function public.vendor_open(text) from public;
grant execute on function public.vendor_open(text) to anon, authenticated;

-- 4. CCF staff logins may save and read enquiries (co/ccf/leads/...).
create or replace function public.can_read(p text) returns boolean
language sql stable security definer set search_path to 'public' as $function$
  select case when public.my_staff() is null then true else
    p like 'co/ccf/jobs/%' or p like 'co/ccf/drives/%' or p like 'co/ccf/cfg/%'
    or p like 'co/ccf/pay/' || public.my_staff() || '/%'
    or p like 'co/ccf/chat/all~%' or p like 'co/ccf/chat/job~%'
    or (p like 'co/ccf/chat/dm~%' and p like '%~' || public.my_staff() || '~%')
    or p like 'co/ccf/presence/%' or p like 'co/ccf/reads/%'
    or p like 'co/ccf/leads/%'
    or p like 'co/gd/plan/%' or p like 'co/gd/plantick/%' end;
$function$;

create or replace function public.can_write(p text) returns boolean
language sql stable security definer set search_path to 'public' as $function$
  select case when public.my_staff() is null then true else
    p like 'co/ccf/jobs/%' or p like 'co/ccf/drives/%'
    or p like 'co/ccf/chat/all~%' or p like 'co/ccf/chat/job~%'
    or (p like 'co/ccf/chat/dm~%' and p like '%~' || public.my_staff() || '~%')
    or p like 'co/ccf/presence/' || public.my_staff() || '~%'
    or p = 'co/ccf/reads/' || public.my_staff()
    or p like 'co/ccf/pay/' || public.my_staff() || '/%'
    or p like 'co/ccf/leads/%'
    or p like 'co/gd/plantick/%' end;
$function$;
