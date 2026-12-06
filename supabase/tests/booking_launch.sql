begin;
insert into auth.users (id) values
  ('20000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000002');
insert into public.user_roles (user_id, role) values ('20000000-0000-4000-8000-000000000002', 'admin');
insert into public.slots (id, starts_at, is_booked) values
  ('30000000-0000-4000-8000-000000000001', now() + interval '10 days', false),
  ('30000000-0000-4000-8000-000000000002', now() + interval '11 days', true),
  ('30000000-0000-4000-8000-000000000003', now() - interval '10 days', false);
insert into public.booking_requests (id, slot_id, name, phone, service, consent_rodo, consent_photos)
values
  ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000003','Test','123456789','Test',false,false),
  ('40000000-0000-4000-8000-000000000002',null,'Test','123456789','Test',false,false);
insert into public.contact_messages (id, name, email, message, consent_rodo)
values ('50000000-0000-4000-8000-000000000001','Test','nobody@example.invalid','Test',true);

set local role anon;
do $$
begin
  assert (select count(*) from public.slots where id::text like '30000000-%') = 1;
  assert not has_table_privilege('public.booking_requests','SELECT,INSERT');
  assert not has_table_privilege('public.contact_messages','SELECT,INSERT');
  assert not has_function_privilege('public.submit_booking(uuid,text,text,text,text,text,text,text,boolean)','EXECUTE');
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
do $$
begin
  assert (select count(*) from public.slots where id::text like '30000000-%') = 1;
  assert not exists(select from public.booking_requests);
  assert not exists(select from public.contact_messages);
  assert not public.has_role('20000000-0000-4000-8000-000000000002','admin');
  assert not has_table_privilege('public.booking_requests','INSERT');
  assert not has_function_privilege('public.submit_booking(uuid,text,text,text,text,text,text,text,boolean)','EXECUTE');
  begin
    insert into public.slots(starts_at) values (now() + interval '12 days');
    raise exception 'test_expected_rls';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
do $$
begin
  assert public.has_role('20000000-0000-4000-8000-000000000002','admin');
  assert not public.has_role('20000000-0000-4000-8000-000000000001','admin');
  assert (select count(*) from public.slots where id::text like '30000000-%') = 3;
  assert exists(select from public.booking_requests where id::text like '40000000-%');
  assert exists(select from public.contact_messages where id::text like '50000000-%');
  insert into public.slots(starts_at) values (now() + interval '12 days') on conflict (starts_at) do nothing;
  assert found;
  assert not has_table_privilege('public.slots','UPDATE');
end $$;
reset role;

set local role service_role;
do $$
declare
  slot uuid := '30000000-0000-4000-8000-000000000001';
  email text := 'launch-test@example.invalid';
  booking uuid;
begin
  for attempt in 1..3 loop
    assert public.submit_booking(slot,'Test','123456789',email,'Test','studio',null,null,false) is not null;
  end loop;
  assert public.submit_booking(slot,'Test','123456789',upper(email),'Test','studio',null,null,false) is null;
  for attempt in 4..20 loop
    assert public.submit_booking(slot,'Test','123456789',attempt || '@example.invalid','Test','studio',null,null,false) is not null;
  end loop;
  assert public.submit_booking(slot,'Test','123456789','other@example.invalid','Test','studio',null,null,false) is null;
  assert (select count(*) from public.booking_requests where slot_id = slot) = 20;
  assert not exists(select from public.booking_requests where slot_id = slot and (consent_rodo or consent_photos));
  assert not has_table_privilege('public.contact_messages','INSERT');

  for booking in select id from public.booking_requests where id::text like '40000000-%' loop
    begin
      update public.booking_requests set status = 'potwierdzone' where id = booking;
      raise exception 'test_expected_rejection';
    exception when raise_exception then
      assert sqlerrm = 'slot_unavailable';
    end;
  end loop;

  update public.booking_requests set confirmation_email_status = 'sending'
    where id = '40000000-0000-4000-8000-000000000002';
  assert (select email_attempted_at is not null from public.booking_requests
    where id = '40000000-0000-4000-8000-000000000002');
end $$;
reset role;

set local role authenticated;
do $$
begin
  begin
    update public.booking_requests set confirmation_email_status = 'failed'
      where id = '40000000-0000-4000-8000-000000000002';
    raise exception 'test_expected_rejection';
  exception when raise_exception then
    assert sqlerrm = 'booking_email_in_progress';
  end;
end $$;
reset role;

update public.booking_requests set email_attempted_at = clock_timestamp() - interval '4 minutes'
  where id = '40000000-0000-4000-8000-000000000002';
set local role authenticated;
do $$
begin
  update public.booking_requests set confirmation_email_status = 'sent'
    where id = '40000000-0000-4000-8000-000000000002';
  assert found;
end $$;
reset role;
rollback;
