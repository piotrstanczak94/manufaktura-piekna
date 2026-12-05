create type public.app_role as enum ('admin');
create type public.booking_status as enum ('oczekuje', 'potwierdzone', 'odrzucone');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

-- Wolne terminy
create table public.slots (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null unique,
  is_booked boolean not null default false,
  created_at timestamptz not null default now()
);
grant select on public.slots to anon, authenticated;
grant insert, update, delete on public.slots to authenticated;
grant all on public.slots to service_role;
alter table public.slots enable row level security;
create policy "Public reads free future slots" on public.slots for select to anon, authenticated
  using (is_booked = false and starts_at > now());
create policy "Admin manages slots" on public.slots for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Zgłoszenia modelek
create table public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid references public.slots(id) on delete set null,
  slot_starts_at timestamptz,
  name text not null,
  phone text not null,
  email text,
  service text not null,
  address_form text not null,
  message text,
  consent_rodo boolean not null,
  consent_photos boolean not null,
  status public.booking_status not null default 'oczekuje',
  created_at timestamptz not null default now()
);
grant select, update, delete on public.booking_requests to authenticated;
grant all on public.booking_requests to service_role;
alter table public.booking_requests enable row level security;
create policy "Admin reads bookings" on public.booking_requests for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admin updates bookings" on public.booking_requests for update to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admin deletes bookings" on public.booking_requests for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Po potwierdzeniu termin znika z kalendarza
create or replace function public.sync_slot_booking()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.slot_id is not null then
    update public.slots set is_booked = (new.status = 'potwierdzone') where id = new.slot_id;
  end if;
  return new;
end $$;
create trigger booking_status_sync after update of status on public.booking_requests
  for each row execute function public.sync_slot_booking();

-- Ogólne wiadomości
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  consent_rodo boolean not null,
  created_at timestamptz not null default now()
);
grant select, delete on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
alter table public.contact_messages enable row level security;
create policy "Admin reads messages" on public.contact_messages for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admin deletes messages" on public.contact_messages for delete to authenticated using (public.has_role(auth.uid(), 'admin'));