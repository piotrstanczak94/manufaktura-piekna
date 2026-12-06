// Serwerowa obsługa formularzy: walidacja (zod), honeypot, zapis do bazy.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const bookingSchema = z.object({
  location: z.enum(["studio", "mobile"]),
  area: z.string().trim().min(1).max(100).optional(),
  slotId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[+\d\s()-]{9,20}$/),
  email: z.string().trim().email().max(120),
  service: z.string().min(2).max(60),
  message: z.string().trim().max(1000).optional().or(z.literal("")),
  adult: z.literal(true),
  consentPhotos: z.boolean(),
  website: z.string().max(0).optional(), // honeypot – musi zostać pusty
}).refine((data) => data.location === "studio" || !!data.area, { path: ["area"], message: "Podaj dzielnicę lub miejscowość." });

export const submitBooking = createServerFn({ method: "POST" })
  .validator((d) => bookingSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: slot } = await supabaseAdmin
      .from("slots")
      .select("id, starts_at, is_booked")
      .eq("id", data.slotId)
      .maybeSingle();
    if (!slot || slot.is_booked || new Date(slot.starts_at) < new Date()) {
      throw new Error("Ten termin nie jest już dostępny.");
    }
    const { error } = await supabaseAdmin.from("booking_requests").insert({
      visit_location: data.location,
      travel_area: data.location === "mobile" ? data.area ?? null : null,
      slot_id: slot.id,
      slot_starts_at: slot.starts_at,
      name: data.name,
      phone: data.phone,
      email: data.email,
      service: data.service,
      message: data.message || null,
      consent_rodo: false,
      consent_photos: data.consentPhotos,
    });
    if (error) throw new Error("Nie udało się wysłać zgłoszenia.");
    try {
      const { notifyStylistOfNewBooking } = await import("./confirmation.server");
      await notifyStylistOfNewBooking();
    } catch {
      console.error("Zgłoszenie zapisano, ale nie udało się potwierdzić wysyłki powiadomienia dla stylistki.");
    }
    return { ok: true };
  });
