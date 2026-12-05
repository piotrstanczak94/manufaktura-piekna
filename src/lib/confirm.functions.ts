import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const notifyVisitDecision = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({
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

    const claim = db.from("booking_requests")
      .update({ status: data.status, confirmation_email_status: "sending" }).eq("id", data.bookingId);
    const { data: visit, error } = await (data.retry
      ? claim.eq("status", data.status).eq("confirmation_email_status", "failed")
      : claim.neq("status", data.status).or("confirmation_email_status.is.null,confirmation_email_status.neq.sending"))
      .select("id,email,service,slot_starts_at").maybeSingle();
    if (error) throw new Error(error.code === "23505" ? "Ten termin jest już zajęty." : "Nie udało się zapisać decyzji.");
    if (!visit) throw new Error("Stan zgłoszenia uległ zmianie. Sprawdź aktualny status.");

    let sent = false;
    try {
      const { sendVisitEmail } = await import("./confirmation.server");
      await sendVisitEmail(visit, data.status);
      sent = true;
    } finally {
      const { error: saveError } = await db.from("booking_requests")
        .update({ confirmation_email_status: sent ? "sent" : "failed" })
        .eq("id", visit.id).eq("status", data.status).eq("confirmation_email_status", "sending");
      if (saveError) throw new Error("Sprawdź wiadomości wysłane. Nie udało się zapisać wyniku wysyłki.");
    }
  });
