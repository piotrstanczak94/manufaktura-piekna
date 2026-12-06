import { afterEach, expect, it, vi } from "vitest";
import { notifyStylistOfNewBooking, sendVisitEmail } from "@/lib/confirmation.server";

const sendMail = vi.hoisted(() => vi.fn());
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

it("notifies the stylist via the business mailbox and links to the admin panel", async () => {
  vi.stubEnv("SMTP_PASSWORD", "test");
  await notifyStylistOfNewBooking();
  expect(sendMail).toHaveBeenCalledOnce();
  expect(sendMail).toHaveBeenCalledWith({
    from: "kontakt@spojrzenie-i-gest.pl",
    to: "kontakt@spojrzenie-i-gest.pl",
    subject: "Nowe zgłoszenie wizyty do rozpatrzenia",
    text: expect.stringContaining("https://spojrzenie-i-gest.pl/admin"),
  });
});

it.each([
  ["potwierdzone", "Potwierdzenie wizyty", "Potwierdzam wizytę"],
  ["odrzucone", "Odmowa rezerwacji", "Przepraszam za tę sytuację"],
] as const)("sends the correct email for %s", async (status, subject, body) => {
  vi.stubEnv("SMTP_PASSWORD", "test");
  await sendVisitEmail({ email: "client@example.com", service: "Manicure", slot_starts_at: "2026-12-10T16:00:00Z" }, status);
  expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
    from: "kontakt@spojrzenie-i-gest.pl", to: "client@example.com",
    subject: expect.stringContaining(subject + " · Manicure"), text: expect.stringContaining(body),
  }));
  expect(sendMail.mock.calls[0]?.[0].text).toContain("17:00");
});

it("reports when Hostinger rejects the sender domain before accepting the message", async () => {
  vi.stubEnv("SMTP_PASSWORD", "test");
  sendMail.mockRejectedValueOnce(Object.assign(new Error("SMTP rejection"), {
    command: "MAIL FROM",
    response: "450 4.1.8: Sender address rejected: Domain not found",
  }));
  await expect(sendVisitEmail({
    email: "client@example.com",
    service: "Manicure",
    slot_starts_at: "2026-12-10T16:00:00Z",
  }, "potwierdzone")).rejects.toThrow("Hostinger odrzucił domenę nadawcy");
});

it("retries a temporary sender rejection before the server accepts the message", async () => {
  vi.stubEnv("SMTP_PASSWORD", "test");
  sendMail.mockRejectedValueOnce(Object.assign(new Error("Temporary SMTP rejection"), {
    command: "MAIL FROM",
    responseCode: 450,
    response: "450 4.1.8: Sender address rejected: Domain not found",
  }));
  await expect(notifyStylistOfNewBooking()).resolves.toBe("sent");
  expect(sendMail).toHaveBeenCalledTimes(2);
});

it("does not resend after the connection drops with an unknown delivery result", async () => {
  vi.stubEnv("SMTP_PASSWORD", "test");
  sendMail.mockRejectedValueOnce(Object.assign(new Error("Connection closed"), { command: "DATA", code: "ECONNECTION" }));
  await expect(sendVisitEmail({
    email: "client@example.com",
    service: "Manicure",
    slot_starts_at: "2026-12-10T16:00:00Z",
  }, "potwierdzone")).rejects.toMatchObject({ delivery: "unknown" });
  expect(sendMail).toHaveBeenCalledOnce();
});
