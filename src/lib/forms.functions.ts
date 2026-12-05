// Serwerowa obsługa formularzy: walidacja (zod), honeypot, zapis do bazy.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const bookingSchema = z.object({
  slotId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[+\d\s()-]{9,20}$/),
  email: z.string().trim().email().max(120),
  service: z.string().min(2).max(60),
  message: z.string().trim().max(1000).optional().or(z.literal("")),
  consentRodo: z.literal(true),
  consentPhotos: z.literal(true),
  website: z.string().max(0).optional(), // honeypot – musi zostać pusty
});

export const submitBooking = createServerFn({ method: "POST" })
  .inputValidator((d) => bookingSchema.parse(d))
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
      slot_id: slot.id,
      slot_starts_at: slot.starts_at,
      name: data.name,
      phone: data.phone,
      email: data.email,
      service: data.service,
      message: data.message || null,
      consent_rodo: true,
      consent_photos: true,
    });
    if (error) throw new Error("Nie udało się wysłać zgłoszenia.");
    // TODO: powiadomienie e-mail do stylistki – po podłączeniu domeny e-mail
    return { ok: true };
  });

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  message: z.string().trim().min(5).max(2000),
  consentRodo: z.literal(true),
  website: z.string().max(0).optional(),
});

export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((d) => contactSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("contact_messages").insert({
      name: data.name,
      email: data.email,
      message: data.message,
      consent_rodo: true,
    });
    if (error) throw new Error("Nie udało się wysłać wiadomości.");
    return { ok: true };
  });
