import { afterEach, expect, it, vi } from "vitest";
import { completeDecisionMail, notifyStylist } from "@/lib/booking-mail.server";
import { gmailSender } from "@/lib/gmail.server";
import { store, type DecisionMail } from "@/lib/store.server";

const sendMail = vi.hoisted(() => vi.fn());
const sender = "stylist@example.com";
vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ sendMail }) },
}));
vi.mock("cloudflare:workers", () => ({
  env: {
    BOOKING_ADMIN_URL: "https://test.spojrzenie-i-gest.pl/admin",
    BOOKING_MAIL_FROM: "stylist@example.com",
    GMAIL_APP_PASSWORD: "test",
  },
  waitUntil: vi.fn(),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

const database = () => store({ read: async () => [], write: async () => 1 });

it("notifies the stylist via Gmail and links to the staging admin panel", async () => {
  sendMail.mockResolvedValue({ accepted: [sender] });
  await notifyStylist(
    {
      from: sender,
      adminUrl: "https://test.spojrzenie-i-gest.pl/admin",
      send: gmailSender("test", sender),
      waitUntil: vi.fn(),
    },
    database(),
    "booking",
  );
  expect(sendMail).toHaveBeenCalledOnce();
  expect(sendMail).toHaveBeenCalledWith(
    expect.objectContaining({
      from: expect.objectContaining({ address: sender }),
      to: expect.objectContaining({ address: sender }),
      subject: "Nowe zgłoszenie wizyty do rozpatrzenia",
      text: expect.stringContaining("https://test.spojrzenie-i-gest.pl/admin"),
    }),
  );
});

it.each([
  ["potwierdzone", "Potwierdzenie wizyty", "Potwierdzam wizytę"],
  ["odrzucone", "Odmowa rezerwacji", "Przepraszam za tę sytuację"],
] as const)(
  "sends the original email for %s",
  async (status, subject, body) => {
    vi.stubEnv("DEV", false);
    sendMail.mockResolvedValue({ accepted: ["client@example.com"] });
    const result = database();
    const finish = vi.spyOn(result, "finishDecisionMail");
    const booking: DecisionMail = {
      id: "booking",
      email: "client@example.com",
      service: "Manicure",
      slot_starts_at: "2026-12-10T16:00:00Z",
      status,
      email_attempt_id: "attempt",
      visit_location: "studio",
      travel_area: null,
    };
    await completeDecisionMail(result, booking);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: expect.objectContaining({ address: sender }),
        to: expect.objectContaining({ address: booking.email }),
        replyTo: expect.objectContaining({
          address: "mstanczak06@gmail.com",
        }),
        subject: expect.stringContaining(subject + " · Manicure"),
        text: expect.stringContaining(body),
      }),
    );
    expect(sendMail.mock.calls[0]?.[0].text).toContain("17:00");
    expect(finish).toHaveBeenCalledWith("booking", "attempt", "sent");
  },
);

it.each([
  [
    Object.assign(new Error("SMTP rejection with recipient details"), {
      responseCode: 535,
      command: "AUTH PLAIN",
    }),
    { outcome: "failed", stage: "AUTH", responseCode: 535 },
  ],
  [
    Object.assign(new Error("Connection closed"), { code: "ECONNECTION" }),
    { outcome: "unknown", stage: "other", responseCode: null },
  ],
])(
  "records the delivery outcome and logs only safe SMTP diagnostics",
  async (error, diagnostic) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      sendMail.mockRejectedValueOnce(error);
      await expect(
        gmailSender("test", sender)("client@example.com", {
          subject: "test",
          text: "test",
        }),
      ).resolves.toBe(diagnostic.outcome);
      expect(sendMail).toHaveBeenCalledOnce();
      expect(warn.mock.calls).toEqual([
        [{ event: "gmail_smtp_delivery", ...diagnostic }],
      ]);
    } finally {
      warn.mockRestore();
    }
  },
);
