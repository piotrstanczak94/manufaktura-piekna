// Wolne terminy + formularz zgłoszenia modelki. To NIE jest automatyczna rezerwacja:
// zgłoszenie dostaje status "oczekuje", stylistka potwierdza je ręcznie.
import { useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { pl } from "date-fns/locale";
import { CalendarHeart, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { bookingEmailLabel, bookingFeedback, serviceOptions } from "@/content/siteContent";
import { submitBooking } from "@/lib/forms.functions";
import { cn } from "@/lib/utils";
import { Reveal, Section, SectionHeading } from "./primitives";

type Slot = { id: string; starts_at: string };

type Submission = { service: string; email: string; startsAt: string };
const formatVisit = (iso: string) => new Intl.DateTimeFormat("pl-PL", {
  dateStyle: "full", timeStyle: "short", timeZone: "Europe/Warsaw",
}).format(new Date(iso));

export function Booking() {
  const { data: slots = [], isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["free-slots"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("slots")
        .select("id, starts_at")
        .eq("is_booked", false)
        .gt("starts_at", new Date().toISOString())
        .order("starts_at");
      if (error) throw error;
      return data as Slot[];
    },
  });

  // Grupowanie terminów po dniu – godziny wynikają wyłącznie z dodanych slotów
  const days = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of slots) {
      const key = format(new Date(s.starts_at), "yyyy-MM-dd");
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    return [...map.entries()];
  }, [slots]);

  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [receipt, setReceipt] = useState<Submission | null>(null);
  const selected = !isError && slots.find((item) => item.id === slot?.id);
  const activeDay = day ?? days[0]?.[0] ?? null;
  const daySlots = days.find(([d]) => d === activeDay)?.[1] ?? [];

  return (
    <Section id="terminy">
      <SectionHeading
        eyebrow="Zgłoszenie"
        title="Wolne terminy"
        intro="Wystarczy wybrać dzień i godzinę, a potem wypełnić krótki formularz. Każde zgłoszenie potwierdzam osobiście."
      />
      {receipt ? (
        <ThankYou receipt={receipt} onAgain={() => { setReceipt(null); setSlot(null); refetch(); }} />
      ) : (
        <Reveal className={selected ? "grid gap-8 lg:grid-cols-[1fr_1.2fr]" : "mx-auto max-w-2xl"}>
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h3 className="flex items-center gap-2 text-2xl">
              <CalendarHeart className="size-5 text-gold-deep" aria-hidden /> 1. Wybór terminu
            </h3>
            {isLoading ? (
              <p className="mt-6 text-muted-foreground">Wczytywanie terminów…</p>
            ) : isError ? (
              <div className="mt-6 space-y-3">
                <p role="alert">Nie udało się wczytać terminów.</p>
                <Button type="button" variant="outline" disabled={isFetching} onClick={() => refetch()}>
                  Spróbuj ponownie
                </Button>
              </div>
            ) : days.length === 0 ? (
              <div className="mt-6 space-y-4">
                <p className="text-muted-foreground">{bookingFeedback.noSlots}</p>
                <Button asChild variant="outline"><a href="#formularz-kontaktowy">{bookingFeedback.ask}</a></Button>
              </div>
            ) : (
              <>
                <div className="mt-6 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Dzień">
                  {days.map(([d]) => {
                    const date = new Date(d);
                    const on = d === activeDay;
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={on}
                        onClick={() => { setDay(d); setSlot(null); }}
                        className={cn(
                          "flex min-w-16 shrink-0 flex-col items-center rounded-xl border px-3 py-2 transition-colors",
                          on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-gold",
                        )}
                      >
                        <span className="text-xs uppercase">{format(date, "EEE", { locale: pl })}</span>
                        <span className="font-display text-2xl">{format(date, "d")}</span>
                        <span className="text-xs">{format(date, "LLL", { locale: pl })}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4" role="group" aria-label="Godzina">
                  {daySlots.map((s) => {
                    const on = slot?.id === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setSlot(s)}
                        className={cn(
                          "min-h-11 rounded-full border text-sm transition-colors",
                          on ? "border-gold-deep bg-gold-gradient text-foreground" : "border-border bg-background hover:border-gold",
                        )}
                      >
                        {format(new Date(s.starts_at), "HH:mm")}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
          {selected && <BookingForm slot={selected} onDone={setReceipt} />}
        </Reveal>
      )}
    </Section>
  );
}

function ThankYou({ receipt, onAgain }: { receipt: Submission; onAgain: () => void }) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-10 text-center" role="status">
      <h3 className="text-4xl">{bookingFeedback.received}</h3>
      <div className="gold-rule mx-auto mt-5 w-16" aria-hidden />
      <p className="mt-6 text-muted-foreground">
        {bookingFeedback.pending}
      </p>
      <p className="mt-3 font-medium">{receipt.service} · {formatVisit(receipt.startsAt)}</p>
      <p className="mt-3 break-words">{bookingFeedback.emailNotice} <strong>{receipt.email}</strong>.</p>
      <Button variant="outline" className="mt-8 rounded-full" onClick={onAgain}>Wróć do kalendarza</Button>
    </div>
  );
}

function BookingForm({ slot, onDone }: { slot: Slot; onDone: (receipt: Submission) => void }) {
  const send = useServerFn(submitBooking);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const service = String(f.get("service") ?? "");
    setPending(true);
    setError(null);
    try {
      await send({
        data: {
          slotId: slot.id,
          name: String(f.get("name") ?? ""),
          phone: String(f.get("phone") ?? ""),
          email,
          service,
          message: String(f.get("message") ?? ""),
          consentRodo: f.get("rodo") === "on",
          consentPhotos: f.get("photos") === "on",
          website: String(f.get("website") ?? ""),
        },
      });
      onDone({ email, service, startsAt: slot.starts_at });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setError(msg.includes("termin") ? msg : "Nie udało się wysłać zgłoszenia. Proszę sprawdzić pola i spróbować ponownie.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-border bg-card p-6 sm:p-8" noValidate={false}>
      <h3 className="text-2xl">2. Dane do kontaktu</h3>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Wybrany termin:{" "}
        <strong className="text-foreground">
          {formatVisit(slot.starts_at)}
        </strong>
      </p>
      {/* Honeypot – ukryte pole dla botów */}
      <div className="hidden" aria-hidden>
        <label>Strona www <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="b-name" label="Imię *"><Input id="b-name" name="name" required minLength={2} maxLength={80} autoComplete="given-name" /></Field>
        <Field id="b-phone" label="Telefon *"><Input id="b-phone" name="phone" type="tel" required pattern="[+\d\s()\-]{9,20}" autoComplete="tel" /></Field>
      </div>
      <Field id="b-email" label={bookingEmailLabel}><Input id="b-email" name="email" type="email" required maxLength={120} autoComplete="email" /></Field>
      <Field id="b-service" label="Usługa *">
        <select id="b-service" name="service" required className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
          <option value="">Wybór usługi…</option>
          {serviceOptions.map((s) => <option key={s}>{s}</option>)}
        </select>
      </Field>
      <Field id="b-msg" label="Wiadomość (opcjonalnie)"><Textarea id="b-msg" name="message" maxLength={1000} rows={3} /></Field>
      <Consent name="rodo">
        Wyrażam zgodę na przetwarzanie moich danych osobowych w celu kontaktu w sprawie zgłoszenia, zgodnie z{" "}
        <Link to="/polityka-prywatnosci" className="underline underline-offset-2">polityką prywatności</Link>. *
      </Consent>
      <Consent name="photos">
        Wyrażam zgodę na wykonanie i publikację zdjęć moich paznokci/rzęs w portfolio i mediach społecznościowych marki
        (szczegóły w <Link to="/polityka-prywatnosci" className="underline underline-offset-2">polityce prywatności</Link>). *
      </Consent>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <Button type="submit" size="lg" className="w-full rounded-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />} Zgłoś udział
      </Button>
    </form>
  );
}

export function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export function Consent({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <label className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
      <input type="checkbox" name={name} required className="mt-1 size-4 shrink-0 accent-[var(--foreground)]" />
      <span>{children}</span>
    </label>
  );
}
