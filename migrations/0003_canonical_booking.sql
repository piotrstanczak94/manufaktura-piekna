-- Keep staging records from the previous Workers build. The canonical form
-- uses the service request as its basis and never records an opt-in it did not ask for.
DROP VIEW calendar;

CREATE TABLE booking_requests_next (
  id TEXT PRIMARY KEY NOT NULL,
  slot_id TEXT REFERENCES slots(id) ON DELETE SET NULL,
  slot_starts_at TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  service TEXT NOT NULL,
  address_form TEXT,
  visit_location TEXT,
  travel_area TEXT,
  message TEXT,
  consent_rodo INTEGER NOT NULL CHECK (consent_rodo IN (0, 1)),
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

INSERT INTO booking_requests_next (id, slot_id, slot_starts_at, name, phone, email, service, address_form, visit_location,
  travel_area, message, consent_rodo, consent_photos, status, created_at, closed_at,
  stylist_email_status, confirmation_email_status, email_attempt_id, email_attempted_at)
SELECT id, slot_id, slot_starts_at, name, phone, email, service, address_form, visit_location,
  travel_area, message, consent_rodo, consent_photos, status, created_at, closed_at,
  stylist_email_status, confirmation_email_status, email_attempt_id, email_attempted_at FROM booking_requests;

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

-- The intake view gives each submission one atomic statement. The email hash
-- exists only in the short-lived counters, never on a booking record.
CREATE TABLE booking_rate_limits (
  bucket TEXT PRIMARY KEY NOT NULL,
  window_start INTEGER NOT NULL,
  submissions INTEGER NOT NULL CHECK (submissions >= 1)
) STRICT;

CREATE VIEW booking_form_intake AS
  SELECT id, slot_id, name, phone, email, service, visit_location, travel_area,
         message, consent_photos, stylist_email_status, NULL AS email_bucket
  FROM booking_requests WHERE 0;

CREATE TRIGGER accept_booking_form INSTEAD OF INSERT ON booking_form_intake
BEGIN
  SELECT RAISE(ABORT, 'booking_slot_unavailable')
    WHERE NOT EXISTS (
      SELECT 1 FROM calendar
      WHERE id = NEW.slot_id AND is_booked = 0 AND starts_at > strftime('%Y-%m-%dT%H:%M:%fZ','now')
    );

  SELECT RAISE(ABORT, 'booking_rate_limited')
    WHERE EXISTS (
      SELECT 1 FROM booking_rate_limits
      WHERE window_start = (unixepoch('now') / 600)
        AND ((bucket = '' AND submissions >= 20)
          OR (bucket = NEW.email_bucket AND submissions >= 3))
    );

  INSERT INTO booking_requests (
    id, slot_id, slot_starts_at, name, phone, email, service, visit_location, travel_area,
    message, consent_rodo, consent_photos, stylist_email_status
  )
    SELECT NEW.id, id, starts_at, NEW.name, NEW.phone, NEW.email, NEW.service, NEW.visit_location,
      NEW.travel_area, NEW.message, 0, NEW.consent_photos, NEW.stylist_email_status
    FROM slots WHERE id = NEW.slot_id;

  DELETE FROM booking_rate_limits WHERE window_start < (unixepoch('now') / 600);

  INSERT INTO booking_rate_limits (bucket, window_start, submissions)
    VALUES ('', (unixepoch('now') / 600), 1), (NEW.email_bucket, (unixepoch('now') / 600), 1)
    ON CONFLICT(bucket) DO UPDATE SET submissions = booking_rate_limits.submissions + 1;
END;
