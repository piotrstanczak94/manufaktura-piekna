import { setTimeout as delay } from "node:timers/promises";
import nodemailer from "nodemailer";
import { z } from "zod";
import { contact, newBookingMessage, visitDecisionMessage, type VisitDecision } from "@/content/siteContent";

const smtpErrorSchema = z.object({
  command: z.string().optional(),
  response: z.string().optional(),
  responseCode: z.number().optional(),
});

function isSenderDomainRejected(error: unknown) {
  const parsed = smtpErrorSchema.safeParse(error);
  return parsed.success && parsed.data.command === "MAIL FROM" &&
    /domain not found/i.test(parsed.data.response ?? "");
}

async function sendMail(to: string, message: { subject: string; text: string }) {
  const user = contact.email;
  const pass = process.env["SMTP_PASSWORD"];
  if (!pass) throw new Error("Brak konfiguracji poczty Hostinger.");
  const transport = nodemailer.createTransport({
    host: "smtp.hostinger.com",
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 8000,
  });
  for (let attempt = 1; ; attempt++) {
    try {
      await transport.sendMail({ from: user, to, ...message });
      return;
    } catch (error) {
      // Rejection at MAIL FROM occurs before the server can accept the message.
      if (attempt === 3 || !isSenderDomainRejected(error) ||
        smtpErrorSchema.parse(error).responseCode !== 450) throw error;
      await delay(attempt * 500);
    }
  }
}

function wasRejected(error: unknown) {
  const smtp = smtpErrorSchema.safeParse(error);
  const code = smtp.success ? smtp.data.responseCode : undefined;
  return code !== undefined && code >= 400 && code < 600;
}

export async function notifyStylistOfNewBooking(): Promise<"sent" | "failed" | "unknown"> {
  if (!process.env["SMTP_PASSWORD"]) return "failed";
  try {
    await sendMail(contact.email, newBookingMessage);
    return "sent";
  } catch (error) {
    return wasRejected(error) ? "failed" : "unknown";
  }
}

export class VisitEmailError extends Error {
  constructor(public delivery: "failed" | "unknown", message: string) {
    super(message);
  }
}

export async function sendVisitEmail(visit: { email: string | null; service: string; slot_starts_at: string | null }, status: VisitDecision) {
  if (!process.env["SMTP_PASSWORD"]) throw new VisitEmailError("failed", "Status zapisany. Skonfiguruj pocztę Hostinger i ponów wysyłkę.");
  const email = z.string().email().safeParse(visit.email);
  if (!email.success || !visit.slot_starts_at) throw new VisitEmailError("failed", "Do wysyłki potrzebne są adres e-mail i data wizyty.");
  const when = new Intl.DateTimeFormat("pl-PL", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Warsaw" })
    .format(new Date(visit.slot_starts_at));
  try {
    await sendMail(email.data, visitDecisionMessage(visit.service, when, status));
  } catch (error) {
    if (isSenderDomainRejected(error)) {
      throw new VisitEmailError("failed", "Status zapisany. Hostinger odrzucił domenę nadawcy, więc wiadomość nie została wysłana. Ponów wysyłkę po naprawie domeny w Hostingerze.");
    }
    if (wasRejected(error)) {
      throw new VisitEmailError("failed", "Status zapisany. Serwer poczty odrzucił wiadomość.");
    }
    throw new VisitEmailError("unknown", "Status zapisany. Sprawdź w Hostingerze, czy wiadomość została wysłana, i odnotuj wynik w panelu.");
  }
}
