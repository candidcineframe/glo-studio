-- Candid Cine Frame client link (quote.html), 12 Dec 2026.
-- Lets the public page read ONLY the packages couples may see, the extras,
-- sample films/galleries/reviews and contact details. Nothing else in the database.
-- Safe to run again.

create or replace function public.ccf_public_offer() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'name',        s->'name',
    'tag',         s->'tag',
    'address',     s->'address',
    'whatsapp',    s->'whatsapp',
    'advance',     s->'advance',
    'balanceDays', s->'balanceDays',
    'extraSheet',  s->'extraSheet',
    'notes',       s->'notes',
    'web',         coalesce(s->'web', '{}'::jsonb),
    'packages',    coalesce((
        select jsonb_agg(jsonb_build_object(
                 'id', p->'id', 'name', p->'name', 'price', p->'price',
                 'photo', p->'photo', 'video', p->'video', 'album', p->'album',
                 'sheets', p->'sheets', 'frames', p->'frames',
                 'includes', p->'includes', 'group', p->'group') order by ord)
        from jsonb_array_elements(s->'packages') with ordinality as x(p, ord)
        where coalesce((p->>'web')::boolean, true)
      ), '[]'::jsonb)
  )
  from (select data as s from public.docs where path = 'co/ccf/cfg/settings') t;
$$;
revoke all on function public.ccf_public_offer() from public;
grant execute on function public.ccf_public_offer() to anon, authenticated;
