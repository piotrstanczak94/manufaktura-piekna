import nodemailer from "nodemailer";
import { z } from "zod";
import { visitDecisionMessage, type VisitDecision } from "@/content/siteContent";

export async function sendVisitEmail(visit: { email: string | null; service: string; slot_starts_at: string | null }, status: VisitDecision) {
  const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = process.env;
  if (!user || !pass) throw new Error("Status zapisany. Skonfiguruj nadawcę Gmail i ponów wysyłkę.");
  const email = z.string().email().safeParse(visit.email);
  if (!email.success || !visit.slot_starts_at) throw new Error("Do wysyłki potrzebne są adres e-mail i data wizyty.");
  const when = new Intl.DateTimeFormat("pl-PL", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Warsaw" })
    .format(new Date(visit.slot_starts_at));
  try {
    await nodemailer.createTransport({ service: "gmail", auth: { user, pass } })
      .sendMail({ from: user, to: email.data, ...visitDecisionMessage(visit.service, when, status) });
  } catch {
    throw new Error("Status zapisany, ale Gmail nie potwierdził wysyłki. Sprawdź folder Wysłane przed ponowieniem.");
  }
}
