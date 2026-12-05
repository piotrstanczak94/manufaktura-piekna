create unique index booking_requests_one_confirmed_per_slot
  on public.booking_requests (slot_id)
  where status = 'potwierdzone' and slot_id is not null;

update public.slots as slot
set is_booked = exists (
  select 1 from public.booking_requests as request
  where request.slot_id = slot.id and request.status = 'potwierdzone'
);

create or replace function public.sync_slot_booking()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- The unique index guarantees that only the confirmed request owns the slot.
  if tg_op <> 'INSERT' and old.status = 'potwierdzone' then
    update public.slots set is_booked = false where id = old.slot_id;
  end if;
  if tg_op <> 'DELETE' and new.status = 'potwierdzone' then
    update public.slots set is_booked = true where id = new.slot_id;
  end if;
  return null;
end $$;

drop trigger booking_status_sync on public.booking_requests;
create trigger booking_status_sync
  after insert or update of status, slot_id or delete on public.booking_requests
  for each row execute function public.sync_slot_booking();
