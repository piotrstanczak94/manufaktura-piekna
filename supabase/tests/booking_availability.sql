begin;

do $$
declare
  slot uuid;
  request_a uuid;
  request_b uuid;
begin
  insert into public.slots (starts_at)
    values (now() + interval '1 day') returning id into slot;

  insert into public.booking_requests (slot_id, name, phone, service, consent_rodo, consent_photos)
    values (slot, 'A', '123456789', 'Manicure', true, true) returning id into request_a;
  insert into public.booking_requests (slot_id, name, phone, service, consent_rodo, consent_photos)
    values (slot, 'B', '123456789', 'Manicure', true, true) returning id into request_b;

  update public.booking_requests set status = 'potwierdzone' where id = request_a;
  assert (select status from public.booking_requests where id = request_b) = 'oczekuje';
  update public.booking_requests set status = 'odrzucone' where id = request_b;
  assert (select is_booked from public.slots where id = slot), 'Odrzucenie B zwolniło potwierdzony termin A';

  begin
    update public.booking_requests set status = 'potwierdzone' where id = request_b;
    raise exception 'Baza dopuściła dwa potwierdzenia na ten sam termin';
  exception when unique_violation then
    null;
  end;

  update public.booking_requests set status = 'odrzucone' where id = request_a;
  assert not (select is_booked from public.slots where id = slot), 'Anulowanie A nie zwolniło terminu';

  update public.booking_requests set status = 'potwierdzone' where id = request_b;
  begin
    delete from public.booking_requests where id = request_b;
    raise exception 'test_expected_rejection';
  exception when raise_exception then
    assert sqlerrm = 'booking_not_closed';
  end;
  begin
    delete from public.slots where id = slot;
    raise exception 'test_expected_rejection';
  exception when raise_exception then
    assert sqlerrm = 'slot_has_confirmed_booking';
  end;
  begin
    update public.booking_requests set closed_at = now() where id = request_b;
    raise exception 'test_expected_rejection';
  exception when raise_exception then
    assert sqlerrm = 'booking_not_ready_to_close';
  end;
  update public.slots set starts_at = now() - interval '1 minute' where id = slot;
  begin
    delete from public.booking_requests where id = request_b;
    raise exception 'test_expected_rejection';
  exception when raise_exception then
    assert sqlerrm = 'booking_not_closed';
  end;
  update public.booking_requests set slot_starts_at = now() - interval '1 minute' where id = request_b;
  update public.booking_requests set closed_at = now() where id = request_b;
  delete from public.booking_requests where id = request_b;
  assert not (select is_booked from public.slots where id = slot), 'Usunięcie potwierdzonego zgłoszenia nie zwolniło terminu';
end $$;

rollback;
