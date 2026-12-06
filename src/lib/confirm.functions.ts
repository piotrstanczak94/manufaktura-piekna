import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const notifyVisitDecision = createServerFn({ method: "POST" })
  .validator((input) => z.object({
    bookingId: z.string().uuid(),
    token: z.string().min(1),
    status: z.enum(["potwierdzone", "odrzucone"]),
    retry: z.boolean(),
  }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: { user }, error: authError } = await db.auth.getUser(data.token);
    if (authError || !user) throw new Error("Zaloguj się ponownie.");
    const { data: role } = await db.from("user_roles").select("role")
      .eq("user_id", user.id).eq("role", "admin").maybeSingle();
    if (!role) throw new Error("Brak dostępu do panelu.");

    const { sendVisitEmail, VisitEmailError } = await import("./confirmation.server");
    const claim = db.from("booking_requests")
      .update({ status: data.status, confirmation_email_status: "sending" }).eq("id", data.bookingId).is("closed_at", null);
    const { data: visit, error } = await (data.retry
      ? claim.eq("status", data.status).eq("confirmation_email_status", "failed")
      : claim.neq("status", data.status).or("confirmation_email_status.is.null,confirmation_email_status.not.in.(sending,unknown)"))
      .select("id,email,service,slot_starts_at,email_attempted_at").maybeSingle();
    if (error?.message === "slot_unavailable") throw new Error("Termin minął albo został usunięty.");
    if (error) throw new Error(error.code === "23505" ? "Ten termin jest już zajęty." : "Nie udało się zapisać decyzji.");
    if (!visit?.email_attempted_at) throw new Error("Stan zgłoszenia uległ zmianie. Sprawdź aktualny status.");

    let delivery: "sent" | "failed" | "unknown" = "unknown";
    let mailError: unknown;
    try {
      await sendVisitEmail(visit, data.status);
      delivery = "sent";
    } catch (error) {
      if (error instanceof VisitEmailError) delivery = error.delivery;
      mailError = error;
    }
    const { data: saved, error: saveError } = await db.from("booking_requests")
      .update({ confirmation_email_status: delivery })
      .eq("id", visit.id).eq("status", data.status).eq("confirmation_email_status", "sending")
      .eq("email_attempted_at", visit.email_attempted_at).select("id").maybeSingle();
    if (saveError || !saved) throw new Error("Sprawdź dziennik poczty. Nie udało się zapisać wyniku wysyłki.");
    if (mailError) throw mailError;
  });
