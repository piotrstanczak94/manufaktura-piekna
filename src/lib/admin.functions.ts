import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const dashboard = createServerFn({ method: "POST" }).handler(
  async () => {
    const { adminStore } = await import("./admin.server");
    const store = await adminStore();
    return store ? store.dashboard() : null;
  },
);

const calendarAction = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("add"),
    dates: z
      .array(
        z
          .string()
          .datetime()
          .refine((date) => Date.parse(date) > Date.now())
          .transform((date) => new Date(date).toISOString()),
      )
      .min(1)
      .max(40),
  }),
  z.object({ type: z.literal("remove"), id: z.string().uuid() }),
]);

export const editCalendar = createServerFn({ method: "POST" })
  .validator(calendarAction)
  .handler(async ({ data }) => {
    const { adminStore } = await import("./admin.server");
    const store = await adminStore();
    if (!store) throw new Error("Brak dostępu");
    switch (data.type) {
      case "add":
        await store.addSlots(data.dates);
        return true;
      case "remove":
        return (await store.removeSlot(data.id)) > 0;
    }
  });

const bookingId = z.string().uuid();
const status = z.enum(["oczekuje", "potwierdzone", "odrzucone"]);
const bookingAction = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("status"),
    id: bookingId,
    status,
    previous: status,
  }),
  z.object({
    type: z.literal("retryMail"),
    id: bookingId,
    status: z.enum(["potwierdzone", "odrzucone"]),
    attempt: z.string().uuid(),
  }),
  z.object({
    type: z.literal("reviewMail"),
    id: bookingId,
    attempt: z.string().uuid(),
    outcome: z.enum(["sent", "failed"]),
  }),
  z.object({ type: z.literal("close"), id: bookingId, status }),
  z.object({ type: z.literal("delete"), id: bookingId }),
]);

export type BookingAction = z.input<typeof bookingAction>;

export const editBooking = createServerFn({ method: "POST" })
  .validator(bookingAction)
  .handler(async ({ data }) => {
    const { adminStore } = await import("./admin.server");
    const store = await adminStore();
    if (!store) throw new Error("Brak dostępu");
    switch (data.type) {
      case "close":
        return (await store.closeBooking(data.id, data.status)) > 0;
      case "delete":
        return (await store.deleteClosedBooking(data.id)) > 0;
      case "reviewMail":
        return (
          (await store.reviewDecisionMail(
            data.id,
            data.attempt,
            data.outcome,
          )) > 0
        );
      case "status":
      case "retryMail": {
        const booking =
          data.type === "status"
            ? await store.changeStatus(data.id, data.status, data.previous)
            : await store.retryDecisionMail(data.id, data.status, data.attempt);
        if (!booking) return false;
        if (booking.email_attempt_id) {
          const { completeDecisionMail } =
            await import("./booking-mail.server");
          await completeDecisionMail(store, booking);
        }
        return true;
      }
    }
  });
