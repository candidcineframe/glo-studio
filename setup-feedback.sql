-- Customer feedback after a bill (GLO Digital). Public page calls these two functions only.
create or replace function public.feedback_open(p_o text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d jsonb; c jsonb; f jsonb;
begin
  select data into d from public.docs where path = 'co/gd/orders/' || p_o;
  if d is null then return null; end if;
  select data into c from public.docs where path = 'co/gd/cfg/feedback';
  select data into f from public.docs where path = 'co/gd/feedback/' || p_o;
  return jsonb_build_object('no', d->>'no', 'name', split_part(coalesce(d->>'name',''),' ',1),
    'done', f is not null, 'stars', f->>'stars',
    'google', coalesce(c->>'google',''), 'pct', coalesce((c->>'pct')::int,10), 'days', coalesce((c->>'days')::int,30), 'cap', coalesce((c->>'cap')::int,500));
end $$;

create or replace function public.feedback_submit(p_o text, p_stars int, p_tags text[], p_comment text, p_lang text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; c jsonb; ph text; pct int; days int; until text; stf text; ch text; now_t text;
begin
  if p_stars < 1 or p_stars > 5 then raise exception 'bad stars'; end if;
  select data into d from public.docs where path = 'co/gd/orders/' || p_o;
  if d is null then raise exception 'unknown order'; end if;
  if exists (select 1 from public.docs where path = 'co/gd/feedback/' || p_o) then raise exception 'already sent'; end if;
  select data into c from public.docs where path = 'co/gd/cfg/feedback';
  pct := coalesce((c->>'pct')::int, 10); days := coalesce((c->>'days')::int, 30);
  now_t := to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  until := to_char((now() at time zone 'Asia/Colombo')::date + days, 'YYYY-MM-DD');
  ph := regexp_replace(coalesce(d->>'phone',''), '\D', '', 'g');
  insert into public.docs(path, coll, data, ts) values ('co/gd/feedback/' || p_o, 'co/gd/feedback',
    jsonb_build_object('order', p_o, 'no', d->>'no', 'phone', d->>'phone', 'name', d->>'name', 'by', d->>'by', 'assignee', d->>'assignee',
      'stars', p_stars, 'tags', to_jsonb(coalesce(p_tags, '{}')), 'comment', left(coalesce(p_comment,''), 1000), 'lang', p_lang, 'ts', now_t), now());
  if length(ph) >= 9 then
    insert into public.docs(path, coll, data, ts) values ('co/gd/customers/' || ph, 'co/gd/customers', jsonb_build_object('phone', d->>'phone', 'ts', now_t), now())
      on conflict (path) do nothing;
    update public.docs set data = data || jsonb_build_object('voucher', jsonb_build_object('pct', pct, 'cap', coalesce((c->>'cap')::int,500), 'until', until, 'from', d->>'no', 'ts', now_t, 'used', false)), updated_at = now()
      where path = 'co/gd/customers/' || ph;
  end if;
  if p_stars <= 3 then
    stf := coalesce(nullif(d->>'by',''), 'monisha');
    ch := 'dm~' || least(stf, 'vasanth') || '~' || greatest(stf, 'vasanth');
    insert into public.docs(path, coll, data, ts) values ('co/ccf/chat/' || ch || '~fb' || p_o, 'co/ccf/chat',
      jsonb_build_object('ch', ch, 'from', 'vasanth', 'ts', now_t, 'imp', true, 'fb', true,
        'text', '⚠️ ' || p_stars || '★ feedback · ' || (d->>'no') || coalesce(' · ' || nullif(d->>'name',''), '') || ' · ' || coalesce(d->>'phone','') ||
                coalesce(E'\n' || nullif(array_to_string(p_tags, ', '), ''), '') || coalesce(E'\n“' || nullif(p_comment, '') || '”', '') ||
                E'\nPlease call the customer today and fix it.'), now())
      on conflict (path) do nothing;
  end if;
  return jsonb_build_object('ok', true, 'pct', pct, 'cap', coalesce((c->>'cap')::int,500), 'until', until, 'google', coalesce(c->>'google',''));
end $$;

grant execute on function public.feedback_open(text), public.feedback_submit(text, int, text[], text, text) to anon, authenticated;
