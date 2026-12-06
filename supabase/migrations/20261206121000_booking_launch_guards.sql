create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce(_user_id = auth.uid(), false)
    and exists (select from public.user_roles where user_id = _user_id and role = _role)
$$;

-- Explicit grants also override defaults on newly provisioned Supabase projects.
revoke all on public.user_roles, public.slots, public.booking_requests, public.contact_messages from public, anon, authenticated;
grant select on public.slots to anon;
grant select on public.user_roles, public.slots, public.booking_requests, public.contact_messages to authenticated;
grant insert (starts_at), delete on public.slots to authenticated;
alter table public.booking_requests
  add column closed_at timestamptz,
  add column email_attempted_at timestamptz,
  add column stylist_email_status text
    check (stylist_email_status in ('sending', 'sent', 'failed', 'unknown')),
  drop constraint booking_requests_confirmation_email_status_check,
  add constraint booking_requests_confirmation_email_status_check
    check (confirmation_email_status in ('sending', 'sent', 'failed', 'unknown'));
grant update (status, confirmation_email_status, closed_at) on public.booking_requests to authenticated;
grant delete on public.booking_requests, public.contact_messages to authenticated;
revoke insert, update, truncate on public.contact_messages from service_role;

create function public.guard_booking_request()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.closed_at is null then
      raise exception using errcode = 'P0001', message = 'booking_not_closed';
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' then
    if old.closed_at is not null then
      -- The FK may detach a historical booking if a free slot is deleted.
      if new is not distinct from old or (
        new.slot_id is null and old.slot_id is not null
        and (to_jsonb(new) - 'slot_id') = (to_jsonb(old) - 'slot_id')
      ) then return new; end if;
      raise exception using errcode = 'P0001', message = 'booking_already_closed';
    end if;

    if old.confirmation_email_status = 'sending'
      and old.email_attempted_at > clock_timestamp() - interval '3 minutes'
      and (new.status is distinct from old.status or new.closed_at is not null
        or (current_user = 'authenticated' and new.confirmation_email_status is distinct from old.confirmation_email_status)) then
      raise exception using errcode = 'P0001', message = 'booking_email_in_progress';
    end if;
  end if;

  if new.closed_at is not null then
    if new.confirmation_email_status in ('sending', 'unknown')
      or (new.status <> 'odrzucone'
        and coalesce((select starts_at from public.slots where id = new.slot_id), new.slot_starts_at) > clock_timestamp()
        and (new.slot_id is not null or new.status = 'potwierdzone')) then
      raise exception using errcode = 'P0001', message = 'booking_not_ready_to_close';
    end if;
    new.closed_at := clock_timestamp();
  end if;

  if new.status = 'potwierdzone' and (tg_op = 'INSERT'
    or old.status is distinct from new.status or new.slot_id is distinct from old.slot_id) then
    perform 1 from public.slots
      where id = new.slot_id and starts_at > clock_timestamp() for update;
    if not found then
      raise exception using errcode = 'P0001', message = 'slot_unavailable';
    end if;
  end if;

  if new.confirmation_email_status = 'sending' and
    (tg_op = 'INSERT' or old.confirmation_email_status is distinct from 'sending') then
    new.email_attempted_at := clock_timestamp();
  end if;
  return new;
end $$;

create trigger guard_booking_request before insert or update or delete on public.booking_requests
  for each row execute function public.guard_booking_request();

create function public.guard_booked_slot()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if old.is_booked then
    raise exception using errcode = 'P0001', message = 'slot_has_confirmed_booking';
  end if;
  return old;
end $$;

create trigger guard_booked_slot before delete on public.slots
  for each row execute function public.guard_booked_slot();

revoke all on function public.guard_booking_request(), public.guard_booked_slot()
  from public, anon, authenticated;

-- Buckets contain only a digest of a normalized email, or an empty key for the global limit.
create table public.booking_rate_limits (
  bucket text primary key,
  window_start timestamptz not null,
  submissions integer not null
);
alter table public.booking_rate_limits enable row level security;
revoke all on public.booking_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on public.booking_rate_limits to service_role;

create function public.submit_booking(
  p_slot_id uuid, p_name text, p_phone text, p_email text, p_service text,
  p_location text, p_area text, p_message text, p_consent_photos boolean
)
returns uuid language plpgsql set search_path = ''
as $$
declare
  slot_time timestamptz;
  request_id uuid;
  window_time timestamptz := date_bin(interval '10 minutes', clock_timestamp(), '2000-01-01 UTC'::timestamptz);
  email_bucket text := encode(sha256(convert_to(lower(trim(p_email)), 'UTF8')), 'hex');
begin
  select starts_at into slot_time from public.slots
    where id = p_slot_id and not is_booked and starts_at > clock_timestamp() for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'slot_unavailable';
  end if;

  -- Both counters and the insert commit together. The global bucket serializes submissions.
  insert into public.booking_rate_limits as counter values ('', window_time, 1)
    on conflict (bucket) do update set window_start = excluded.window_start,
      submissions = case when counter.window_start = excluded.window_start then counter.submissions + 1 else 1 end
    where counter.window_start < excluded.window_start
       or (counter.window_start = excluded.window_start and counter.submissions < 20);
  if not found then return null; end if;

  insert into public.booking_rate_limits as counter values (email_bucket, window_time, 1)
    on conflict (bucket) do update set window_start = excluded.window_start,
      submissions = case when counter.window_start = excluded.window_start then counter.submissions + 1 else 1 end
    where counter.window_start < excluded.window_start
       or (counter.window_start = excluded.window_start and counter.submissions < 3);
  if not found then
    update public.booking_rate_limits set submissions = submissions - 1 where bucket = '';
    return null;
  end if;

  delete from public.booking_rate_limits where window_start < window_time;

  insert into public.booking_requests (
    slot_id, slot_starts_at, name, phone, email, service,
    visit_location, travel_area, message, consent_rodo, consent_photos, stylist_email_status
  ) values (p_slot_id, slot_time, p_name, p_phone, p_email, p_service,
    p_location, p_area, p_message, false, p_consent_photos, 'sending') returning id into request_id;
  return request_id;
end $$;

revoke all on function public.submit_booking(uuid, text, text, text, text, text, text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.submit_booking(uuid, text, text, text, text, text, text, text, boolean)
  to service_role;
