import {
  brand,
  newBookingMessage,
  visitDecisionMessage,
} from "@/content/siteContent";
import type { DecisionMail, store } from "./store.server";

export async function bookingMailer() {
  if (import.meta.env.DEV) return null;
  const { env, waitUntil } = await import("cloudflare:workers");
  const password = env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!password || !env.BOOKING_MAIL_FROM) return null;
  const { gmailSender } = await import("./gmail.server");
  return {
    adminUrl: env.BOOKING_ADMIN_URL,
    from: env.BOOKING_MAIL_FROM,
    send: gmailSender(password, env.BOOKING_MAIL_FROM),
    waitUntil,
  };
}

export async function notifyStylist(
  mailer: NonNullable<Awaited<ReturnType<typeof bookingMailer>>>,
  data: ReturnType<typeof store>,
  id: string,
) {
  const outcome = await mailer.send(mailer.from, {
    ...newBookingMessage,
    text: newBookingMessage.text.replace(
      `${brand.url}/admin`,
      () => mailer.adminUrl,
    ),
  });
  await data.finishStylistMail(id, outcome);
}

const appointmentTime = new Intl.DateTimeFormat("pl-PL", {
  dateStyle: "full",
  timeStyle: "short",
  timeZone: "Europe/Warsaw",
});

export async function completeDecisionMail(
  data: ReturnType<typeof store>,
  booking: DecisionMail,
) {
  const { id, email, service, status, email_attempt_id, slot_starts_at } =
    booking;
  if (!email || status === "oczekuje" || !email_attempt_id) return;

  const mailer = await bookingMailer();
  const when = appointmentTime.format(new Date(slot_starts_at));
  const outcome = mailer
    ? await mailer.send(email, visitDecisionMessage(service, when, status))
    : "failed";
  if (!(await data.finishDecisionMail(id, email_attempt_id, outcome))) {
    throw new Error(
      "Sprawdź Wysłane w Gmailu. Wynik wysyłki nie został zapisany.",
    );
  }
}
