type Value = string | number | null;
export interface Database {
  read<T>(sql: string, ...args: Value[]): Promise<T[]>;
  write(sql: string, ...args: Value[]): Promise<number>;
}

type Slot = { id: string; starts_at: string };
type Booking = {
  slotId: string;
  name: string;
  phone: string;
  email: string;
  service: string;
  location: "studio" | "mobile";
  area?: string | undefined;
  message?: string | undefined;
  consentPhotos: boolean;
};
export type MailOutcome = "sent" | "failed" | "unknown";
type MailStatus = "sending" | MailOutcome;
type Status = "oczekuje" | "potwierdzone" | "odrzucone";
type DecisionStatus = Exclude<Status, "oczekuje">;
type RequestRow = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  service: string;
  address_form: string | null;
  visit_location: Booking["location"] | null;
  travel_area: string | null;
  consent_photos: number;
  message: string | null;
  slot_id: string | null;
  slot_starts_at: string;
  created_at: string;
  status: Status;
  closed_at: string | null;
  stylist_email_status: MailStatus | null;
  confirmation_email_status: MailStatus | null;
  email_attempt_id: string | null;
  email_attempted_at: string | null;
  can_close: number;
  needs_mail_review: number;
};
type MessageRow = {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
};
export type DecisionMail = Pick<
  RequestRow,
  | "id"
  | "email"
  | "service"
  | "slot_starts_at"
  | "status"
  | "email_attempt_id"
  | "visit_location"
  | "travel_area"
>;

const editableBooking = `closed_at IS NULL AND (
  confirmation_email_status IS NULL OR confirmation_email_status NOT IN ('sending', 'unknown')
)`;
const closableBooking = `${editableBooking} AND
  (status = 'odrzucone' OR slot_starts_at <= ? OR slot_id IS NULL)`;
const reviewableMail = `(confirmation_email_status = 'unknown' OR
  (confirmation_email_status = 'sending' AND email_attempted_at <= ?))`;
const decisionMailFields =
  "id, email, service, slot_starts_at, status, email_attempt_id, visit_location, travel_area";
// Wait longer than the SMTP timeouts before allowing a stuck send to be reviewed.
const mailReviewCutoff = () => new Date(Date.now() - 180_000).toISOString();

export function store(db: Database) {
  const now = () => new Date().toISOString();
  return {
    freeSlots: () =>
      db.read<Slot>(
        "SELECT id, starts_at FROM calendar WHERE is_booked = 0 AND starts_at > ? ORDER BY starts_at",
        now(),
      ),
    async book(b: Booking, notifyStylist = false) {
      const id = crypto.randomUUID();
      const email = b.email.trim();
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(email.toLowerCase()),
      );
      const emailBucket = Array.from(new Uint8Array(hash), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
      try {
        await db.write(
          `INSERT INTO booking_form_intake
            (id, slot_id, name, phone, email, service, visit_location, travel_area, message,
             consent_photos, stylist_email_status, email_bucket)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          id,
          b.slotId,
          b.name,
          b.phone,
          email,
          b.service,
          b.location,
          b.location === "mobile" ? (b.area ?? null) : null,
          b.message || null,
          Number(b.consentPhotos),
          notifyStylist ? "sending" : null,
          emailBucket,
        );
        return id;
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        if (message.includes("booking_rate_limited")) return null;
        if (message.includes("booking_slot_unavailable"))
          throw new Error("Ten termin nie jest już dostępny.");
        throw error;
      }
    },
    finishStylistMail: (id: string, outcome: MailOutcome) =>
      db.write(
        "UPDATE booking_requests SET stylist_email_status = ? WHERE id = ? AND stylist_email_status = 'sending'",
        outcome,
        id,
      ),
    async isAdmin(email: string) {
      const roles = await db.read(
        "SELECT 1 FROM user_roles WHERE email = ? AND role = 'admin'",
        email,
      );
      return roles.length === 1;
    },
    async dashboard() {
      const [slots, bookings, messages] = await Promise.all([
        db.read<Slot & { is_booked: number }>(
          "SELECT * FROM calendar WHERE starts_at > ? ORDER BY starts_at",
          now(),
        ),
        db.read<RequestRow>(
          `SELECT id, name, phone, email, service, address_form, visit_location, travel_area,
                  consent_photos, message, slot_id, slot_starts_at, created_at, status, closed_at, stylist_email_status,
                  confirmation_email_status, email_attempt_id, email_attempted_at,
                  CASE WHEN ${closableBooking} THEN 1 ELSE 0 END AS can_close,
                  CASE WHEN closed_at IS NULL AND ${reviewableMail} THEN 1 ELSE 0 END AS needs_mail_review
             FROM booking_requests ORDER BY created_at DESC`,
          now(),
          mailReviewCutoff(),
        ),
        db.read<MessageRow>(
          "SELECT id, name, email, message, created_at FROM contact_messages ORDER BY created_at DESC",
        ),
      ]);
      return { slots, bookings, messages };
    },
    addSlots: (dates: string[]) =>
      db.write(
        `INSERT INTO slots (id, starts_at) VALUES ${dates.map(() => "(?, ?)").join(",")}
       ON CONFLICT(starts_at) DO NOTHING`,
        ...dates.flatMap((date) => [crypto.randomUUID(), date]),
      ),
    removeSlot: (id: string) =>
      db.write(
        "DELETE FROM slots WHERE id = ? AND NOT EXISTS (SELECT 1 FROM booking_requests WHERE slot_id = ? AND status IN ('potwierdzone','oczekuje'))",
        id,
        id,
      ),
    async changeStatus(id: string, status: Status, previous: Status) {
      const [booking] = await db.read<DecisionMail>(
        `UPDATE booking_requests
            SET status = ?1,
                confirmation_email_status = CASE WHEN ?2 IS NOT NULL AND email IS NOT NULL THEN 'sending' END,
                email_attempt_id = CASE WHEN email IS NOT NULL THEN ?2 END,
                email_attempted_at = CASE WHEN ?2 IS NOT NULL AND email IS NOT NULL THEN ?3 END
          WHERE id = ?4 AND status = ?5 AND status <> ?1 AND ${editableBooking}
            AND (?1 <> 'potwierdzone' OR (
              EXISTS (SELECT 1 FROM slots WHERE id = booking_requests.slot_id AND starts_at > ?3)
              AND NOT EXISTS (
                SELECT 1 FROM booking_requests AS other
                  WHERE other.slot_id = booking_requests.slot_id
                    AND other.status = 'potwierdzone'
                    AND other.id <> booking_requests.id
              )
            ))
          RETURNING ${decisionMailFields}`,
        status,
        status === "oczekuje" ? null : crypto.randomUUID(),
        now(),
        id,
        previous,
      );
      return booking;
    },
    async retryDecisionMail(
      id: string,
      status: DecisionStatus,
      previousAttempt: string,
    ) {
      const [booking] = await db.read<DecisionMail>(
        `UPDATE booking_requests SET confirmation_email_status = 'sending',
                email_attempt_id = ?, email_attempted_at = ?
          WHERE id = ? AND status = ? AND email_attempt_id = ? AND closed_at IS NULL
            AND email IS NOT NULL AND confirmation_email_status = 'failed'
          RETURNING ${decisionMailFields}`,
        crypto.randomUUID(),
        now(),
        id,
        status,
        previousAttempt,
      );
      return booking;
    },
    finishDecisionMail: (id: string, attempt: string, outcome: MailOutcome) =>
      db.write(
        `UPDATE booking_requests SET confirmation_email_status = ?
          WHERE id = ? AND email_attempt_id = ? AND confirmation_email_status = 'sending'`,
        outcome,
        id,
        attempt,
      ),
    reviewDecisionMail: (
      id: string,
      attempt: string,
      outcome: "sent" | "failed",
    ) =>
      db.write(
        `UPDATE booking_requests SET confirmation_email_status = ?
          WHERE id = ? AND email_attempt_id = ? AND closed_at IS NULL AND ${reviewableMail}`,
        outcome,
        id,
        attempt,
        mailReviewCutoff(),
      ),
    closeBooking: (id: string, status: Status) =>
      db.write(
        `UPDATE booking_requests SET closed_at = ?
          WHERE id = ? AND status = ? AND ${closableBooking}`,
        now(),
        id,
        status,
        now(),
      ),
    deleteClosedBooking: (id: string) =>
      db.write(
        "DELETE FROM booking_requests WHERE id = ? AND closed_at IS NOT NULL",
        id,
      ),
  };
}
