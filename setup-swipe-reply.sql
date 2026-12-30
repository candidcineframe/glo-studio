-- Swipe to reply: a message sent from a staff phone may answer one message of the same chat (owner, 30 Dec 2026).
-- Needs setup-staff-link.sql. Safe to run twice, before or after setup-app-chat.sql. No stored message changes.
-- It puts one small addition into each of three functions of the staff link, and stops, changing nothing, if a place is not as expected.
-- (The same additions stand in setup-staff-link.sql, for a fresh set-up.) Undo: undo-swipe-reply.sql.
begin;
do $do$
declare r record; f text;
begin
  for r in select * from (values
    ('public._sl_chat()', $q$'file', d.data->'file'))$q$, $q$'file', d.data->'file', 're', d.data->'re'))$q$),
    ('public._sl_view(text,text)', $q$   'limit', case when p_co = 'gd' then$q$, $q$   'reply', true,
   'limit', case when p_co = 'gd' then$q$),
    ('public.staff_link(text,text,jsonb)', $q$    perform public._sl_say(t || '~' || aid, t, cid, txt, x); return ok;$q$, $q$    -- an answer to one message of the same chat (setup-swipe-reply.sql): the phone names it, the short copy is made here
    x := x || coalesce((select jsonb_build_object('re', jsonb_strip_nulls(jsonb_build_object('id', a->'re'->>'id', 'from', m.data->>'from', 'text', left(regexp_replace(coalesce(m.data->'file'->>'name', m.data->>'text', ''), '\s+', ' ', 'g'), 160),
        'k', case when m.data ? 'file' then 'file' when coalesce(m.data->>'img', '') <> '' then 'photo' when coalesce(m.data->>'aud', '') <> '' then 'voice' end))) from public.docs m where m.path = 'co/ccf/chat/' || (a->'re'->>'id') and m.data->>'ch' = t), '{}');
    perform public._sl_say(t || '~' || aid, t, cid, txt, x); return ok;$q$)) v(fn, was, now_) loop
    f := pg_get_functiondef(r.fn::regprocedure);
    if strpos(f, r.now_) > 0 then continue; end if;                                                          -- already done
    if (length(f) - length(replace(f, r.was, ''))) / length(r.was) <> 1 then raise exception 'Swipe to reply: % is not as expected, nothing was changed', r.fn; end if;
    execute replace(f, r.was, r.now_);
  end loop;
end $do$;
-- answers written in GLO Books before this script: copied again for the phones, now with the quoted message (link_chat is only a copy)
delete from public.link_chat c using public.docs d where d.path = c.path and d.coll = 'co/ccf/chat' and d.data ? 're' and not c.x ? 're';
commit;
