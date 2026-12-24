-- AI Studio on the staff's Macs: who accepted the notice about what is recorded, in which words and when.
-- Needs setup-pin.sql and setup-staff-apps.sql. Adds one table and two functions, changes nothing else. Safe to run twice.
-- Undo: drop function public.notice_mine(text), public.notice_accept(text, text, text, text, text), public._desk_me();
--   the table notice_accepts holds the staff's consent, so keep it.
create table if not exists public.notice_accepts (
  co text not null, sid text not null, version text not null,          -- version = made from the words, new words = new version
  lang text not null check (lang in ('en', 'ta')), words text not null, -- exactly what the person read
  app text, device text, at timestamptz not null default now(),
  primary key (co, sid, version));
alter table public.notice_accepts enable row level security;
revoke all on public.notice_accepts from anon, authenticated;
grant select on public.notice_accepts to authenticated;
drop policy if exists notice_accepts_owner on public.notice_accepts;
create policy notice_accepts_owner on public.notice_accepts for select to authenticated
  using (split_part((select public.pin_who()), '|', 1) = 'owner');

-- the person signed in with a PIN on this device, by the same rule as staff_clock()
create or replace function public._desk_me() returns public.pin_sessions
language sql stable security definer set search_path = public as $$
  select x from public.pin_sessions x join public.staff_pins q on q.co = x.co and q.sid = x.sid
  where auth.uid() is not null and public.my_staff() is null and x.session_id = auth.jwt()->>'session_id'
    and not q.must_change and x.at > now() - interval '18 hours' and public._pin_person(x.co, x.sid) is not null $$;

create or replace function public.notice_mine(p_version text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me();
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  return jsonb_build_object('ok', true, 'accepted',
    exists (select 1 from public.notice_accepts n where n.co = s.co and n.sid = s.sid and n.version = p_version));
end $$;

-- The first acceptance stays as it is: accepting the same words again changes nothing.
create or replace function public.notice_accept(p_version text, p_lang text, p_text text, p_app text default null, p_device text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.pin_sessions := public._desk_me();
begin
  if s.session_id is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if coalesce(p_version, '') !~ '^[a-z0-9]{4,40}$' or coalesce(p_lang, '') not in ('en', 'ta') or length(coalesce(p_text, '')) not between 20 and 8000 then
    return jsonb_build_object('ok', false, 'error', 'notice'); end if;
  insert into public.notice_accepts(co, sid, version, lang, words, app, device)
  values (s.co, s.sid, p_version, p_lang, p_text, left(p_app, 40), left(p_device, 80)) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public._desk_me(), public.notice_mine(text), public.notice_accept(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.notice_mine(text), public.notice_accept(text, text, text, text, text) to authenticated;
