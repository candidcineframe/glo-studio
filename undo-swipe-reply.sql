-- Way back for setup-swipe-reply.sql: the phones stop offering Reply. The messages stay stored, also the answers.
begin;
do $do$
declare r record; f text;
begin
  for r in select * from (values
    ('public._sl_chat()', $q$'file', d.data->'file', 're', d.data->'re'))$q$, $q$'file', d.data->'file'))$q$),
    ('public._sl_view(text,text)', $q$   'reply', true,
   'limit', case when p_co = 'gd' then$q$, $q$   'limit', case when p_co = 'gd' then$q$),
    ('public.staff_link(text,text,jsonb)', $q$    -- an answer to one message of the same chat (setup-swipe-reply.sql): the phone names it, the short copy is made here
    x := x || coalesce((select jsonb_build_object('re', jsonb_strip_nulls(jsonb_build_object('id', a->'re'->>'id', 'from', m.data->>'from', 'text', left(regexp_replace(coalesce(m.data->'file'->>'name', m.data->>'text', ''), '\s+', ' ', 'g'), 160),
        'k', case when m.data ? 'file' then 'file' when coalesce(m.data->>'img', '') <> '' then 'photo' when coalesce(m.data->>'aud', '') <> '' then 'voice' end))) from public.docs m where m.path = 'co/ccf/chat/' || (a->'re'->>'id') and m.data->>'ch' = t), '{}');
    perform public._sl_say(t || '~' || aid, t, cid, txt, x); return ok;$q$, $q$    perform public._sl_say(t || '~' || aid, t, cid, txt, x); return ok;$q$)) v(fn, was, now_) loop
    f := pg_get_functiondef(r.fn::regprocedure);
    if strpos(f, r.was) = 0 then continue; end if;
    execute replace(f, r.was, r.now_);
  end loop;
end $do$;
commit;
