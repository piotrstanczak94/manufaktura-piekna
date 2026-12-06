import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { bookingFeedback, serviceOptions } from "@/content/siteContent";

const bookingSchema = z.object({
  location: z.enum(["studio", "mobile"]),
  area: z.string().trim().min(1).max(100).optional(),
  slotId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[+\d\s()-]{9,20}$/),
  email: z.string().trim().email().max(120),
  service: z.string().refine((service) => serviceOptions.some((option) => option === service)),
  message: z.string().trim().max(1000).optional().or(z.literal("")),
  adult: z.literal(true),
  consentPhotos: z.boolean(),
  website: z.string().max(0).optional(), // honeypot – musi zostać pusty
}).refine((data) => data.location === "studio" || !!data.area, { path: ["area"], message: "Podaj dzielnicę lub miejscowość." });

export const submitBooking = createServerFn({ method: "POST" })
  .validator((d) => bookingSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: bookingId, error } = await supabaseAdmin.rpc("submit_booking", {
      p_slot_id: data.slotId,
      p_location: data.location,
      p_area: data.location === "mobile" ? data.area ?? null : null,
      p_name: data.name,
      p_phone: data.phone,
      p_email: data.email,
      p_service: data.service,
      p_message: data.message || null,
      p_consent_photos: data.consentPhotos,
    });
    if (error?.message === "slot_unavailable") throw new Error(bookingFeedback.unavailable);
    if (error) throw new Error("Nie udało się wysłać zgłoszenia.");
    if (!bookingId) return { ok: false };
    try {
      const { notifyStylistOfNewBooking } = await import("./confirmation.server");
      const status = await notifyStylistOfNewBooking();
      const { error: saveError } = await supabaseAdmin.from("booking_requests")
        .update({ stylist_email_status: status }).eq("id", bookingId).eq("stylist_email_status", "sending");
      if (saveError || status !== "sent") console.error("Wynik powiadomienia dla stylistki:", saveError ? "status_not_saved" : status);
    } catch {
      console.error("Zgłoszenie zapisano, ale nie udało się potwierdzić wysyłki powiadomienia dla stylistki.");
    }
    return { ok: true };
  });
