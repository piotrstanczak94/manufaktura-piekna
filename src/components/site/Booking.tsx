import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { pl } from "date-fns/locale";
import { CalendarHeart, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { bookingEligibility, bookingIntro, bookingEmailLabel, bookingFeedback, contact, serviceOptions, visitLocation } from "@/content/siteContent";
import { freeSlots, getBookingVerification, submitBooking } from "@/lib/forms.functions";
import { cn } from "@/lib/utils";
import { BookingChallenge } from "./BookingChallenge";
import { Reveal, Section, SectionHeading } from "./primitives";

type Slot = { id: string; starts_at: string };

type Submission = { service: string; email: string; startsAt: string };
const formatVisit = (iso: string) => new Intl.DateTimeFormat("pl-PL", {
  dateStyle: "full", timeStyle: "short", timeZone: "Europe/Warsaw",
}).format(new Date(iso));

export function Booking() {
  const { data: slots = [], isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["free-slots"],
    queryFn: () => freeSlots(),
  });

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
        intro={bookingIntro}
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
                <Button asChild variant="outline"><a href={`mailto:${contact.email}?subject=${encodeURIComponent(bookingFeedback.emailSubject)}`}>{bookingFeedback.ask}</a></Button>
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
  const confirmation = useRef<HTMLDivElement>(null);

  useEffect(() => {
    confirmation.current?.focus({ preventScroll: true });
    confirmation.current?.scrollIntoView?.({ block: "start" });
  }, []);

  return (
    <div ref={confirmation} tabIndex={-1} className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-10 text-center" role="status">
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
  const verification = useQuery({
    queryKey: ["booking-verification"],
    queryFn: () => getBookingVerification(),
  });
  const siteKey = verification.data?.siteKey;
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [challengeVersion, setChallengeVersion] = useState(0);
  const canSubmit = verification.data && !verification.isError &&
    (!verification.data.required || Boolean(siteKey && turnstileToken));
  const [location, setLocation] = useState<"studio" | "mobile" | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || !canSubmit) return;
    if (!location) return setError(visitLocation.label);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const service = String(f.get("service") ?? "");
    setPending(true);
    setError(null);
    try {
      const result = await send({
        data: {
          slotId: slot.id,
          name: String(f.get("name") ?? ""),
          phone: String(f.get("phone") ?? ""),
          location,
          area: location === "mobile" ? String(f.get("area") ?? "").trim() : undefined,
          email,
          service,
          message: String(f.get("message") ?? ""),
          adult: f.get("adult") === "on",
          consentPhotos: f.get("photos") === "on",
          website: String(f.get("website") ?? ""),
          turnstileToken: turnstileToken ?? undefined,
        },
      });
      if (!result.ok) {
        setError(result.reason === "verification"
          ? bookingFeedback.verificationFailed
          : bookingFeedback.rateLimited);
        return;
      }
      onDone({ email, service, startsAt: slot.starts_at });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setError(msg.includes("termin") ? msg : "Nie udało się wysłać zgłoszenia. Proszę sprawdzić pola i spróbować ponownie.");
    } finally {
      if (siteKey) {
        setTurnstileToken(null);
        setChallengeVersion((version) => version + 1);
      }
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
      <div className="hidden" aria-hidden>
        <label>Strona www <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="b-name" label="Imię *"><Input id="b-name" name="name" required minLength={2} maxLength={80} autoComplete="given-name" /></Field>
        <Field id="b-phone" label="Telefon *"><Input id="b-phone" name="phone" type="tel" required pattern={String.raw`[+\d\s\(\)\-]{9,20}`} autoComplete="tel" /></Field>
      </div>
      <Field id="b-email" label={bookingEmailLabel}><Input id="b-email" name="email" type="email" required maxLength={120} autoComplete="email" /></Field>
      <Field id="b-service" label="Usługa *">
        <select id="b-service" name="service" required className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
          <option value="">Wybór usługi…</option>
          {serviceOptions.map((s) => <option key={s}>{s}</option>)}
        </select>
      </Field>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">{visitLocation.label}</legend>
        {(["studio", "mobile"] as const).map((value) => (
          <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-input px-3">
            <input type="radio" name="location" value={value} required checked={location === value} onChange={() => setLocation(value)} />
            {visitLocation[value]}
          </label>
        ))}
      </fieldset>
      {location === "mobile" && (
        <Field id="b-area" label={visitLocation.area}>
          <Input id="b-area" name="area" required maxLength={100} pattern={".*\\S.*"} list="b-areas" aria-describedby="b-area-hint" />
          <datalist id="b-areas">{visitLocation.suggestions.map((area) => <option key={area} value={area} />)}</datalist>
          <p id="b-area-hint" className="text-sm text-muted-foreground">{visitLocation.hint}</p>
        </Field>
      )}
      <Field id="b-msg" label="Wiadomość (opcjonalnie)"><Textarea id="b-msg" name="message" maxLength={1000} rows={3} /></Field>
      <p className="text-sm text-muted-foreground">
        {bookingEligibility.privacyNotice}{" "}
        <Link to="/polityka-prywatnosci" className="underline underline-offset-2">polityce prywatności</Link>.
      </p>
      <Consent name="adult">{bookingEligibility.adult}</Consent>
      <Consent name="photos" required={false}>{bookingEligibility.photos}</Consent>
      {siteKey && <BookingChallenge key={challengeVersion} siteKey={siteKey} onToken={setTurnstileToken} />}
      {verification.isPending && <p className="text-sm text-muted-foreground" aria-live="polite">{bookingFeedback.verificationLoading}</p>}
      {(verification.isError || (verification.data?.required && !siteKey)) && (
        <p className="text-sm text-destructive" role="alert">
          {bookingFeedback.verificationUnavailable}{" "}
          <a className="underline" href={`mailto:${contact.email}`}>{bookingFeedback.contactByEmail}</a>
        </p>
      )}
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <Button type="submit" size="lg" className="w-full rounded-full" disabled={pending || !canSubmit}>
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

export function Consent({ name, children, required = true }: { name: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
      <input type="checkbox" name={name} required={required} className="mt-1 size-4 shrink-0 accent-[var(--foreground)]" />
      <span>{children}</span>
    </label>
  );
}
