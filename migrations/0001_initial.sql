-- D1 uses a single schema. user_roles is the equivalent of public.user_roles.
CREATE TABLE user_roles (
  email TEXT PRIMARY KEY COLLATE NOCASE NOT NULL,
  role TEXT NOT NULL CHECK (role = 'admin')
) STRICT;

CREATE TABLE slots (
  id TEXT PRIMARY KEY NOT NULL,
  starts_at TEXT UNIQUE NOT NULL
) STRICT;

CREATE TABLE booking_requests (
  id TEXT PRIMARY KEY NOT NULL,
  slot_id TEXT REFERENCES slots(id) ON DELETE SET NULL,
  slot_starts_at TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  service TEXT NOT NULL,
  address_form TEXT NOT NULL,
  message TEXT,
  consent_rodo INTEGER NOT NULL CHECK (consent_rodo = 1),
  consent_photos INTEGER NOT NULL CHECK (consent_photos = 1),
  status TEXT NOT NULL DEFAULT 'oczekuje'
    CHECK (status IN ('oczekuje','potwierdzone','odrzucone')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (status <> 'potwierdzone' OR slot_id IS NOT NULL)
) STRICT;

CREATE UNIQUE INDEX one_confirmed_per_slot ON booking_requests(slot_id)
  WHERE status = 'potwierdzone';
CREATE INDEX bookings_by_slot ON booking_requests(slot_id);

-- Derive availability from the confirmed booking, including after cancellation.
CREATE VIEW calendar AS
  SELECT s.id, s.starts_at, EXISTS(
    SELECT 1 FROM booking_requests b
    WHERE b.slot_id = s.id AND b.status = 'potwierdzone'
  ) AS is_booked FROM slots s;

CREATE TABLE contact_messages (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  consent_rodo INTEGER NOT NULL CHECK (consent_rodo = 1),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
) STRICT;
