import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { localDatabase } from "../src/lib/local.server.ts";
import { store } from "../src/lib/store.server.ts";
import { allowed } from "../src/lib/access.server.ts";

const tomorrow = new Date(Date.now() + 86400000).toISOString();
const contact = {
  name: "Test",
  email: "test@example.org",
  message: "Wiadomość",
};
const bookingFor = (slotId) => ({
  ...contact,
  slotId,
  phone: "000000000",
  service: "Manicure hybrydowy",
  location: "studio",
  consentPhotos: true,
});

test("only the confirmed request occupies a slot, releasing it restores availability", async () => {
  const data = store(localDatabase());
  await data.addSlots([tomorrow, tomorrow, "2020-01-01T10:00:00.000Z"]);
  const slots = await data.freeSlots();
  assert.equal(slots.length, 1);
  const slotId = slots[0].id;
  const booking = bookingFor(slotId);
  await data.book(booking);
  await data.book(booking);
  assert.equal(await data.removeSlot(slotId), 0);
  const {
    bookings: [a, b],
  } = await data.dashboard();
  assert.equal(a.status, "oczekuje");
  const [confirmed, conflict] = await Promise.all([
    data.changeStatus(a.id, "potwierdzone", "oczekuje"),
    data.changeStatus(b.id, "potwierdzone", "oczekuje"),
  ]);
  assert.equal(confirmed.status, "potwierdzone");
  assert.equal(conflict, undefined);
  assert.equal(
    await data.changeStatus(a.id, "potwierdzone", "potwierdzone"),
    undefined,
  );
  assert.ok(await data.changeStatus(b.id, "odrzucone", "oczekuje"));
  assert.deepEqual(await data.freeSlots(), []);
  await assert.rejects(data.book(booking), /dostępny/);
  await data.finishDecisionMail(a.id, confirmed.email_attempt_id, "sent");
  assert.ok(await data.changeStatus(a.id, "odrzucone", "potwierdzone"));
  assert.deepEqual(await data.freeSlots(), slots);
  assert.equal(await data.removeSlot(slotId), 1);
  assert.equal(
    await data.changeStatus(a.id, "potwierdzone", "odrzucone"),
    undefined,
  );
  await assert.rejects(data.book(booking), /dostępny/);
});

test("dashboard keeps the complete travel address alongside legacy district entries", async () => {
  const data = store(localDatabase());
  await data.addSlots([tomorrow]);
  const [{ id: slotId }] = await data.freeSlots();
  const areas = ["Jeżyce", "Testowa 12A m. 8, 62-264 Plewiska (gm. Komorniki)"];
  for (const area of areas) {
    await data.book({ ...bookingFor(slotId), location: "mobile", area });
  }
  assert.deepEqual(
    (await data.dashboard()).bookings.map((b) => b.travel_area).sort(),
    areas,
  );
});

test("records a home visit without photo consent and keeps a separate stylist notification status", async () => {
  const data = store(localDatabase());
  await data.addSlots([tomorrow]);
  const [{ id: slotId }] = await data.freeSlots();
  const booking = {
    ...bookingFor(slotId),
    location: "mobile",
    consentPhotos: false,
  };
  await assert.rejects(data.book(booking), /CHECK constraint failed/);
  const id = await data.book({ ...booking, area: "Jeżyce" }, true);
  const {
    bookings: [saved],
  } = await data.dashboard();
  assert.equal(saved.id, id);
  assert.equal(saved.visit_location, "mobile");
  assert.equal(saved.travel_area, "Jeżyce");
  assert.equal(saved.consent_photos, 0);
  assert.equal(saved.stylist_email_status, "sending");
  await data.finishStylistMail(id, "sent");
  assert.equal(
    (await data.dashboard()).bookings[0].stylist_email_status,
    "sent",
  );
});

test("reviews an uncertain send before allowing one retry, then closes and deletes a booking", async () => {
  const data = store(localDatabase());
  await data.addSlots([tomorrow]);
  const [{ id: slotId }] = await data.freeSlots();
  const id = await data.book(bookingFor(slotId));
  assert.equal(await data.closeBooking(id, "oczekuje"), 0);
  assert.equal(await data.deleteClosedBooking(id), 0);

  const decision = await data.changeStatus(id, "odrzucone", "oczekuje");
  assert.equal(
    await data.reviewDecisionMail(id, decision.email_attempt_id, "failed"),
    0,
  );
  assert.equal(await data.changeStatus(id, "oczekuje", "odrzucone"), undefined);
  assert.equal(
    await data.finishDecisionMail(id, decision.email_attempt_id, "unknown"),
    1,
  );
  assert.equal(await data.closeBooking(id, "odrzucone"), 0);
  assert.equal(
    await data.retryDecisionMail(id, "odrzucone", decision.email_attempt_id),
    undefined,
  );
  assert.equal((await data.dashboard()).bookings[0].needs_mail_review, 1);

  assert.equal(
    await data.reviewDecisionMail(id, decision.email_attempt_id, "failed"),
    1,
  );
  const retries = await Promise.all([
    data.retryDecisionMail(id, "odrzucone", decision.email_attempt_id),
    data.retryDecisionMail(id, "odrzucone", decision.email_attempt_id),
  ]);
  assert.equal(retries.filter(Boolean).length, 1);
  const retry = retries.find(Boolean);
  assert.equal(
    await data.finishDecisionMail(id, decision.email_attempt_id, "sent"),
    0,
  );
  assert.equal(
    await data.finishDecisionMail(id, retry.email_attempt_id, "sent"),
    1,
  );
  assert.equal(await data.closeBooking(id, "odrzucone"), 1);
  assert.equal(await data.changeStatus(id, "oczekuje", "odrzucone"), undefined);
  assert.equal(await data.deleteClosedBooking(id), 1);
  assert.deepEqual((await data.dashboard()).bookings, []);
});

test("upgrades an existing 0001 SQLite database without losing historical bookings", async () => {
  const directory = mkdtempSync(join(tmpdir(), "martusi-legacy-"));
  const file = join(directory, "legacy.sqlite");
  try {
    const raw = new DatabaseSync(file);
    raw.exec(readFileSync("migrations/0001_initial.sql", "utf8"));
    raw
      .prepare("INSERT INTO slots (id, starts_at) VALUES (?, ?)")
      .run("old-slot", tomorrow);
    raw
      .prepare(
        `INSERT INTO booking_requests (
        id, slot_id, slot_starts_at, name, phone, service, address_form, consent_rodo, consent_photos, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, 'potwierdzone')`,
      )
      .run(
        "old-booking",
        "old-slot",
        tomorrow,
        "Stare zgłoszenie",
        "123456789",
        "Manicure",
        "Na ty",
      );
    raw.close();

    const upgraded = localDatabase(file);
    const data = store(upgraded);
    const {
      bookings: [saved],
    } = await data.dashboard();
    assert.equal(saved.id, "old-booking");
    assert.equal(saved.status, "potwierdzone");
    assert.equal(saved.consent_photos, 1);
    assert.equal(saved.visit_location, null);
    assert.equal(saved.confirmation_email_status, null);
    assert.deepEqual(await data.freeSlots(), []);
    assert.deepEqual(await upgraded.read("PRAGMA foreign_key_check"), []);
    assert.equal(
      (await store(localDatabase(file)).dashboard()).bookings.length,
      1,
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("archived contact messages remain available to the dashboard", async () => {
  const db = localDatabase();
  await db.write(
    "INSERT INTO contact_messages (id, name, email, message, consent_rodo) VALUES (?, ?, ?, ?, 1)",
    crypto.randomUUID(),
    contact.name,
    contact.email,
    contact.message,
  );
  const { messages } = await store(db).dashboard();
  assert.equal(messages.length, 1);
  assert.equal(messages[0].message, contact.message);
});

test("D1 intake applies the shared email and global limits without requiring photo consent", async () => {
  const db = localDatabase();
  const data = store(db);
  await data.addSlots([tomorrow]);
  const [{ id: slotId }] = await data.freeSlots();
  const input = { ...bookingFor(slotId), consentPhotos: false };
  for (let count = 0; count < 3; count++) assert.ok(await data.book(input));
  assert.equal(
    await data.book({ ...input, email: contact.email.toUpperCase() }),
    null,
  );
  for (let count = 0; count < 17; count++)
    assert.ok(await data.book({ ...input, email: `${count}@example.org` }));
  assert.equal(
    await data.book({ ...input, email: "over-limit@example.org" }),
    null,
  );
  assert.deepEqual(
    (
      await db.read(
        "SELECT DISTINCT consent_rodo, consent_photos FROM booking_requests",
      )
    ).map((row) => ({ ...row })),
    [{ consent_rodo: 0, consent_photos: 0 }],
  );
  assert.equal((await data.dashboard()).bookings.length, 20);
});

test("an explicit role and valid Access token are required", async () => {
  const db = localDatabase();
  const data = store(db);
  assert.equal(await data.isAdmin(contact.email), false);
  await db.write(
    "INSERT INTO user_roles(email,role) VALUES (?, 'admin')",
    contact.email,
  );
  assert.equal(await data.isAdmin(contact.email.toUpperCase()), true);
  assert.equal(await data.isAdmin("other@example.org"), false);
  for (const token of [undefined, contact.email, "invalid.jwt.token"]) {
    assert.equal(
      await allowed(token, "team", "audience", () =>
        assert.fail("unverified identity"),
      ),
      false,
    );
  }
  assert.equal(
    await allowed("token", undefined, undefined, data.isAdmin),
    false,
  );
});

test("accepts only signed, unexpired tokens for the configured Access application", async (t) => {
  const { generateKeyPair, exportJWK, SignJWT } = await import("jose");
  const pair = await generateKeyPair("RS256", { extractable: true });
  const pub = {
    ...(await exportJWK(pair.publicKey)),
    alg: "RS256",
    kid: "access-test",
  };
  const attacker = await generateKeyPair("RS256");
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(
      String(url),
      "https://test-tenant.cloudflareaccess.com/cdn-cgi/access/certs",
    );
    return Response.json({ keys: [pub] });
  });
  const issue = ({
    email = "test@example.org",
    issuer = "https://test-tenant.cloudflareaccess.com",
    audience = "test-app",
    expiry = "5m",
    privateKey = pair.privateKey,
  } = {}) =>
    new SignJWT({ email })
      .setProtectedHeader({ alg: "RS256", kid: "access-test" })
      .setIssuer(issuer)
      .setAudience(audience)
      .setSubject("test-user")
      .setIssuedAt()
      .setExpirationTime(expiry)
      .sign(privateKey);

  const data = store(localDatabase());
  const verify = (token) =>
    allowed(token, "test-tenant", "test-app", async (email) => {
      return email === "test@example.org";
    });
  assert.equal(await verify(await issue()), true);
  assert.equal(
    await verify(await issue({ email: "stranger@example.org" })),
    false,
  );
  assert.equal(await verify(await issue({ audience: "other-app" })), false);
  assert.equal(
    await verify(await issue({ issuer: "https://other.cloudflareaccess.com" })),
    false,
  );
  assert.equal(await verify(await issue({ expiry: 1 })), false);
  assert.equal(
    await verify(await issue({ privateKey: attacker.privateKey })),
    false,
  );
  assert.equal(
    await allowed(await issue(), "test-tenant", "test-app", data.isAdmin),
    false,
  );
});

test("D1 adapter binds values separately and reports database changes", async () => {
  const { d1Database } = await import("../src/lib/d1.server.ts");
  const local = localDatabase();
  // Mirror the D1 prepare/bind/all/run interface against the local SQL engine.
  const db = d1Database({
    prepare(sql) {
      let args = [];
      const statement = {
        bind(...params) {
          args = params;
          return statement;
        },
        async all() {
          return { results: await local.read(sql, ...args) };
        },
        async run() {
          return { meta: { changes: await local.write(sql, ...args) } };
        },
      };
      return statement;
    },
  });
  const data = store(db);
  assert.equal(await data.addSlots([tomorrow]), 1);
  assert.equal(await data.addSlots([tomorrow]), 0);
  assert.equal((await data.freeSlots()).length, 1);
  const [{ id }] = await data.freeSlots();
  const message = "x'); DROP TABLE slots; --";
  assert.ok(await data.book({ ...bookingFor(id), message }));
  assert.equal((await data.dashboard()).bookings[0].message, message);
  assert.equal((await data.freeSlots()).length, 1);
});
