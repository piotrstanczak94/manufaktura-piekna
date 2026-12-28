-- Rebuild the table to allow declining photo consent. Preserve existing
-- choices and leave the visit location unknown for older requests.
DROP VIEW calendar;

CREATE TABLE booking_requests_next (
  id TEXT PRIMARY KEY NOT NULL,
  slot_id TEXT REFERENCES slots(id) ON DELETE SET NULL,
  slot_starts_at TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  service TEXT NOT NULL,
  address_form TEXT NOT NULL,
  visit_location TEXT,
  travel_area TEXT,
  message TEXT,
  consent_rodo INTEGER NOT NULL CHECK (consent_rodo = 1),
  consent_photos INTEGER NOT NULL CHECK (consent_photos IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'oczekuje'
    CHECK (status IN ('oczekuje', 'potwierdzone', 'odrzucone')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  closed_at TEXT,
  stylist_email_status TEXT
    CHECK (stylist_email_status IN ('sending', 'sent', 'failed', 'unknown')),
  confirmation_email_status TEXT
    CHECK (confirmation_email_status IN ('sending', 'sent', 'failed', 'unknown')),
  email_attempt_id TEXT,
  email_attempted_at TEXT,
  CHECK (status <> 'potwierdzone' OR slot_id IS NOT NULL),
  CHECK (CASE visit_location
    WHEN 'studio' THEN travel_area IS NULL
    WHEN 'mobile' THEN travel_area IS NOT NULL AND length(trim(travel_area)) BETWEEN 1 AND 100
    ELSE visit_location IS NULL AND travel_area IS NULL
  END),
  CHECK (closed_at IS NULL OR confirmation_email_status NOT IN ('sending', 'unknown')),
  CHECK (
    (confirmation_email_status IS NULL AND email_attempt_id IS NULL AND email_attempted_at IS NULL)
    OR (confirmation_email_status IS NOT NULL AND email_attempt_id IS NOT NULL AND email_attempted_at IS NOT NULL)
  )
) STRICT;

INSERT INTO booking_requests_next (
  id, slot_id, slot_starts_at, name, phone, email, service, address_form, message,
  consent_rodo, consent_photos, status, created_at
)
SELECT id, slot_id, slot_starts_at, name, phone, email, service, address_form, message,
  consent_rodo, consent_photos, status, created_at
FROM booking_requests;

DROP TABLE booking_requests;
ALTER TABLE booking_requests_next RENAME TO booking_requests;

CREATE UNIQUE INDEX one_confirmed_per_slot ON booking_requests(slot_id)
  WHERE status = 'potwierdzone';
CREATE INDEX bookings_by_slot ON booking_requests(slot_id);

CREATE VIEW calendar AS
  SELECT s.id, s.starts_at, EXISTS(
    SELECT 1 FROM booking_requests b
    WHERE b.slot_id = s.id AND b.status = 'potwierdzone'
  ) AS is_booked FROM slots s;
