import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { bookingFeedback, serviceOptions } from "@/content/siteContent";
import { travelAddress, formatAddress } from "./travelAddress";

const bookingSchema = z
  .object({
    location: z.enum(["studio", "mobile"]),
    address: travelAddress.optional(),
    slotId: z.guid(),
    name: z.string().trim().min(2).max(80),
    phone: z
      .string()
      .trim()
      .regex(/^[+\d\s()-]{9,20}$/),
    email: z.string().trim().email().max(120),
    service: z
      .string()
      .refine((service) => serviceOptions.some((option) => option === service)),
    message: z.string().trim().max(1000).optional().or(z.literal("")),
    adult: z.literal(true),
    consentPhotos: z.boolean(),
    turnstileToken: z.string().min(1).max(2048).optional(),
    website: z.string().max(0).optional(), // honeypot – musi zostać pusty
  })
  .refine((data) => data.location === "studio" || !!data.address, {
    path: ["address"],
    message: "Podaj adres wizyty.",
  });

export const submitBooking = createServerFn({ method: "POST" })
  .validator((d) => bookingSchema.parse(d))
  .handler(async ({ data }) => {
    const { turnstileToken, address, ...booking } = data;
    const area =
      booking.location === "mobile" && address
        ? formatAddress(address)
        : undefined;
    const { verifyBookingChallenge } = await import("./turnstile.server");
    if (!(await verifyBookingChallenge(turnstileToken))) {
      return { ok: false, reason: "verification" } as const;
    }

    const [{ connect }, { bookingMailer, notifyStylist }] = await Promise.all([
      import("./database.server"),
      import("./booking-mail.server"),
    ]);
    const { data: store } = await connect();
    const mailer = await bookingMailer();
    const id = await store
      .book({ ...booking, area }, Boolean(mailer))
      .catch((error: unknown) => {
        if (
          error instanceof Error &&
          error.message === bookingFeedback.unavailable
        )
          throw error;
        throw new Error("Nie udało się wysłać zgłoszenia.");
      });
    if (!id) return { ok: false } as const;
    if (mailer) {
      mailer.waitUntil(
        notifyStylist(mailer, store, id).catch(() => {
          console.error(
            "Nie udało się zapisać wyniku powiadomienia dla stylistki.",
          );
        }),
      );
    }
    return { ok: true } as const;
  });

export const getBookingVerification = createServerFn({ method: "GET" }).handler(
  async () => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "no-store");
    const { bookingVerificationSettings } = await import("./turnstile.server");
    return bookingVerificationSettings();
  },
);

export const freeSlots = createServerFn({ method: "GET" }).handler(async () => {
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader("Cache-Control", "no-store");
  const { connect } = await import("./database.server");
  return (await connect()).data.freeSlots();
});
