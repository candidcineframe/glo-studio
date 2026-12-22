-- Basic salary and other pay details leave the GLO staff list, and bank details leave the CCF team list (playbook rule R24).
-- Every studio device can open those lists. The details move to co/gd/cfg/staffpay and co/ccf/cfg/teambank, which only the owner
-- and accounts can open. Needs setup-read-limits.sql first. Put the matching app version live FIRST. Safe to run twice.
-- Undo: drop trigger docs_pay_strip on public.docs; then put the details back with the statement at the end of this file.

create or replace function public._is_private(p text) returns boolean
language sql immutable as $$
  select p ~ '^(backup/|co/ccf/(chat/dm~|pay/|payroll/|exp/|aus/|ownerq/)|co/gd/((voice|fines|advances|ownerq|payments|bank|bankstmts|payroll|cheques|assets|inbox|ownerdocs|owner|hrdraft|intercompany|backup)/|cfg/(hr|reviewBonus|reviewInsights|staffpay)$)|co/ccf/cfg/teambank$)' $$;

-- w = pin_who()
create or replace function public._can_see(p text, d jsonb, w text) returns boolean
language sql immutable as $$
  select coalesce(case
    when p = 'co/ccf/cfg/teambank' then split_part(w,'|',1) in ('owner','manager')
    when split_part(w,'|',1) in ('owner','crew') then true
    when split_part(w,'|',2) = '' then false
    when p like 'co/ccf/chat/dm~%' then split_part(w,'|',2) in (split_part(split_part(p,'/',4),'~',2), split_part(split_part(p,'/',4),'~',3))
    when p like 'co/ccf/pay/%' then split_part(w,'|',1) = 'manager' or split_part(p,'/',4) = split_part(w,'|',2)
    when p like 'co/gd/voice/%' then d->>'by' = split_part(w,'|',2)
    when p ~ '^co/gd/(fines|advances)/' then split_part(w,'|',1) = 'manager' or d->>'sid' = split_part(w,'|',2)
    when p ~ '^co/(gd|ccf)/ownerq/' then split_part(w,'|',1) = 'manager' or d->>'by' = split_part(w,'|',2)
    when p ~ '^(backup/|co/gd/(ownerdocs|owner|hrdraft|intercompany|backup)/)' then false
    else split_part(w,'|',1) = 'manager' end, false) $$;

create or replace function public._pay_strip(d jsonb, k text[]) returns jsonb
language sql immutable set search_path = public as $$
  select case when d->'list' is null or jsonb_typeof(d->'list') <> 'array' then d else jsonb_set(d, '{list}', coalesce((
    select jsonb_agg(case when jsonb_typeof(o) = 'object' then o - k else o end order by n)
    from jsonb_array_elements(d->'list') with ordinality x(o, n)), '[]'::jsonb)) end $$;

-- an old copy of the app or an old offline save can't put the details back into the open lists
create or replace function public.pay_strip_guard() returns trigger language plpgsql set search_path = public as $$
begin
  new.data := public._pay_strip(new.data, case when new.path = 'co/gd/cfg/staff' then array['basic','incFull','incDay','epf','epfFrom','epfNo'] else array['bank'] end);
  return new;
end $$;
revoke all on function public._pay_strip(jsonb, text[]), public.pay_strip_guard() from public, anon, authenticated;
grant execute on function public._pay_strip(jsonb, text[]) to authenticated, service_role;

-- move, then clear. The first run fills the private records; a second run finds nothing to move.
insert into public.docs(path, coll, data, updated_at)
select x.dst, regexp_replace(x.dst, '/[^/]+$', ''), jsonb_build_object('list', l.list), now()
from (values ('co/gd/cfg/staff','co/gd/cfg/staffpay',array['basic','incFull','incDay','epf','epfFrom','epfNo']),
             ('co/ccf/cfg/team','co/ccf/cfg/teambank',array['bank'])) x(src, dst, k)
join public.docs d on d.path = x.src
cross join lateral (select jsonb_agg(p.pay || jsonb_build_object('id', p.id) order by p.n) list from (
  select n, o->>'id' id, (select jsonb_object_agg(e.key, e.value) from jsonb_each(o) e where e.key = any(x.k)) pay
  from jsonb_array_elements(d.data->'list') with ordinality y(o, n)) p where p.pay is not null) l
where l.list is not null
on conflict (path) do nothing;

drop trigger if exists docs_pay_strip on public.docs;
create trigger docs_pay_strip before insert or update on public.docs
for each row when (new.path in ('co/gd/cfg/staff','co/ccf/cfg/team')) execute function public.pay_strip_guard();
update public.docs set data = data, updated_at = now() where path in ('co/gd/cfg/staff','co/ccf/cfg/team');

/* undo, after dropping the trigger:
update public.docs d set updated_at = now(), data = jsonb_set(d.data, '{list}', (select jsonb_agg(o || coalesce((select p from jsonb_array_elements(b.data->'list') p where p->>'id' = o->>'id'), '{}') order by n) from jsonb_array_elements(d.data->'list') with ordinality x(o, n)))
from public.docs b where (d.path, b.path) in (('co/gd/cfg/staff','co/gd/cfg/staffpay'), ('co/ccf/cfg/team','co/ccf/cfg/teambank'));
delete from public.docs where path in ('co/gd/cfg/staffpay','co/ccf/cfg/teambank');
*/
