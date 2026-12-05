import { afterEach, expect, it, vi } from "vitest";
import { sendVisitEmail } from "@/lib/confirmation.server";

const sendMail = vi.hoisted(() => vi.fn());
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

it.each([
  ["potwierdzone", "Potwierdzenie wizyty", "Potwierdzam wizytę"],
  ["odrzucone", "Odmowa rezerwacji", "Przepraszam za tę sytuację"],
] as const)("sends the correct email for %s", async (status, subject, body) => {
  vi.stubEnv("GMAIL_USER", "sender@example.com");
  vi.stubEnv("GMAIL_APP_PASSWORD", "test");
  await sendVisitEmail({ email: "client@example.com", service: "Manicure", slot_starts_at: "2026-12-10T16:00:00Z" }, status);
  expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
    from: "sender@example.com", to: "client@example.com",
    subject: expect.stringContaining(subject + " · Manicure"), text: expect.stringContaining(body),
  }));
  expect(sendMail.mock.calls[0]?.[0].text).toContain("17:00");
});
