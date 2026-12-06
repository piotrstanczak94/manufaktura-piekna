import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { pl } from "date-fns/locale";
import { Trash2 } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import type { Session } from "@supabase/supabase-js";
import { visitLocation } from "@/content/siteContent";
import { notifyVisitDecision } from "@/lib/confirm.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Panel stylistki | Manufaktura" },
      { name: "description", content: "Panel administracyjny – terminy i zgłoszenia." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Panel stylistki | Manufaktura" },
      { property: "og:description", content: "Panel administracyjny." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

const fmt = (d: string) => format(new Date(d), "EEE d MMM yyyy, HH:mm", { locale: pl });

function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const userId = session?.user.id;
  const { data: isAdmin, isPending: checkingRole, isError: roleError } = useQuery({
    queryKey: ["admin-role", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return false;
      const { data, error } = await supabase.from("user_roles")
        .select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
      if (error) throw error;
      return data?.role === "admin";
    },
  });

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <Link to="/" className="eyebrow">← Strona</Link>
          <h1 className="mt-2 text-4xl">Panel stylistki</h1>
        </div>
        {session && <Button variant="outline" className="rounded-full" onClick={() => supabase.auth.signOut()}>Wyloguj</Button>}
      </div>
      {!ready ? null : !session ? <Login /> : checkingRole ? <p>Sprawdzanie uprawnień…</p> : roleError ? (
        <p className="text-destructive" role="alert">Nie udało się sprawdzić uprawnień. Odśwież stronę.</p>
      ) : !isAdmin ? (
        <p className="text-destructive">To konto nie ma dostępu do panelu.</p>
      ) : <Dashboard userId={session.user.id} />}
    </main>
  );
}

function Login() {
  const [msg, setMsg] = useState<string | null>(null);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")), password = String(f.get("password"));
    setMsg(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMsg("Nieprawidłowy e-mail lub hasło.");
  }
  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-4 rounded-2xl border border-border bg-card p-8">
      <h2 className="text-2xl">Logowanie</h2>
      <div className="space-y-2"><Label htmlFor="a-email">E-mail</Label><Input id="a-email" name="email" type="email" required autoComplete="email" /></div>
      <div className="space-y-2"><Label htmlFor="a-pass">Hasło</Label><Input id="a-pass" name="password" type="password" required minLength={8} autoComplete="current-password" /></div>
      {msg && <p className="text-sm text-muted-foreground" role="alert">{msg}</p>}
      <Button type="submit" className="w-full rounded-full">Zaloguj</Button>
    </form>
  );
}

const emailReviewDelay = 180_000;
const statuses = ["oczekuje", "potwierdzone", "odrzucone"] as const;

function Dashboard({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [slotError, setSlotError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const slots = useQuery({
    queryKey: ["admin-slots", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("slots").select("*").gte("starts_at", new Date().toISOString()).order("starts_at");
      if (error) throw error;
      return data;
    },
  });
  const bookings = useQuery({
    queryKey: ["admin-bookings", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("booking_requests").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    refetchInterval: (query) => query.state.data?.some((booking) => booking.confirmation_email_status === "sending" ||
      (booking.stylist_email_status === "sending" && Date.parse(booking.created_at) > Date.now() - emailReviewDelay)) ? 10_000 : false,
  });
  const messages = useQuery({
    queryKey: ["admin-messages", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("contact_messages").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => qc.invalidateQueries();

  async function sendVisitDecision(bookingId: string, status: "potwierdzone" | "odrzucone", retry: boolean) {
    setStatusError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Zaloguj się ponownie.");
      await notifyVisitDecision({ data: { bookingId, status, retry, token: session.access_token } });
    } catch (error) {
      setStatusError(error instanceof Error ? error.message : "Sprawdź stan wysyłki.");
    } finally {
      await refresh();
    }
  }

  async function removeClosedBooking(id: string, status: (typeof statuses)[number], consentPhotos: boolean) {
    const photoReminder = consentPhotos
      ? "\n\nJeśli zdjęcia są publikowane, najpierw zachowaj oddzielnie zapis zgody powiązany z tymi zdjęciami."
      : "";
    if (!window.confirm("Usuń dane zakończonego zgłoszenia? Tej operacji nie można cofnąć." + photoReminder)) return;

    setStatusError(null);
    const { data, error } = await supabase.from("booking_requests").delete()
      .eq("id", id).eq("status", status)
      .or("confirmation_email_status.is.null,confirmation_email_status.neq.sending")
      .select("id").maybeSingle();
    if (error || !data) setStatusError("Nie udało się usunąć zgłoszenia. Sprawdź jego aktualny status.");
    await refresh();
  }

  async function closeBooking(booking: Tables<"booking_requests">) {
    if (!window.confirm("Czy sprawa jest zakończona? Zakończonego zgłoszenia nie można ponownie otworzyć.")) return;
    setStatusError(null);
    const { data, error } = await supabase.from("booking_requests").update({ closed_at: new Date().toISOString() })
      .eq("id", booking.id).eq("status", booking.status).is("closed_at", null).select("id").maybeSingle();
    if (error || !data) setStatusError("Nie udało się zamknąć zgłoszenia. Sprawdź jego aktualny stan.");
    await refresh();
  }

  async function recordMailReview(booking: Tables<"booking_requests">, delivered: boolean) {
    if (!window.confirm(delivered
      ? "Czy dziennik poczty potwierdza wysłanie wiadomości?"
      : "Czy dziennik poczty potwierdza, że wiadomość nie została wysłana? Po zapisaniu będzie można ręcznie ponowić wysyłkę.")) return;
    setStatusError(null);
    const update = supabase.from("booking_requests").update({ confirmation_email_status: delivered ? "sent" : "failed" })
      .eq("id", booking.id).eq("status", booking.status).is("closed_at", null);
    const { data, error } = await (booking.confirmation_email_status === "unknown"
      ? update.eq("confirmation_email_status", "unknown")
      : update.eq("confirmation_email_status", "sending").or(
        `email_attempted_at.is.null,email_attempted_at.lte.${new Date(Date.now() - emailReviewDelay).toISOString()}`
      )).select("id").maybeSingle();
    if (error || !data) setStatusError("Nie udało się zapisać wyniku. Sprawdź aktualny stan wysyłki.");
    await refresh();
  }

  async function addSlot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const date = String(f.get("date"));
    const times = String(f.get("times")).split(/[,\s]+/).filter(Boolean);
    setSlotError(null);
    const parsed = times.map((time) => new Date(`${date}T${time}`));
    if (!parsed.length || parsed.some((time) => !Number.isFinite(time.getTime()) || time.getTime() <= Date.now())) {
      setSlotError("Wpisz przyszłe godziny w formacie GG:MM.");
      return;
    }
    const rows = parsed.map((time) => ({ starts_at: time.toISOString() }));
    const { error } = await supabase.from("slots").upsert(rows, { onConflict: "starts_at", ignoreDuplicates: true });
    if (error) {
      setSlotError("Nie udało się dodać terminu.");
      return;
    }
    form.reset();
    refresh();
  }

  return (
    <Tabs defaultValue="bookings">
      <TabsList className="mb-6">
        <TabsTrigger value="bookings">Zgłoszenia{bookings.isSuccess && ` (${bookings.data.length})`}</TabsTrigger>
        <TabsTrigger value="slots">Terminy</TabsTrigger>
        <TabsTrigger value="messages">Archiwum wiadomości</TabsTrigger>
      </TabsList>

      <TabsContent value="bookings" className="space-y-3">
        {bookings.isPending && <p role="status">Wczytywanie…</p>}
        {bookings.isError && <p role="alert" className="text-destructive">Nie udało się pobrać zgłoszeń. <button type="button" className="underline" onClick={() => bookings.refetch()}>Spróbuj ponownie</button></p>}
        {statusError && <p className="text-destructive" role="alert">{statusError}</p>}
        {bookings.isSuccess && bookings.data.length === 0 && <p className="text-muted-foreground">Brak zgłoszeń.</p>}
        {bookings.isSuccess && bookings.data.map((b) => {
          const stale = b.confirmation_email_status === "sending" && (!b.email_attempted_at || Date.parse(b.email_attempted_at) <= Date.now() - emailReviewDelay);
          const review = stale || b.confirmation_email_status === "unknown";
          const sending = b.confirmation_email_status === "sending" && !stale;
          const past = b.slot_starts_at !== null && Date.parse(b.slot_starts_at) <= Date.now();
          const canClose = !b.closed_at && !sending && !review &&
            (b.status === "odrzucone" || past || (!b.slot_id && (b.status !== "potwierdzone" || !b.slot_starts_at)));
          return (
            <article key={b.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-xl">{b.name} · {b.service}</p>
                  <p className="text-sm text-muted-foreground">
                    {b.slot_starts_at ? fmt(b.slot_starts_at) : "—"} · tel. <a className="underline" href={`tel:${b.phone}`}>{b.phone}</a>
                    {b.email && <> · {b.email}</>}
                  </p>
                  {b.visit_location && <p className="mt-1 break-words text-sm">{visitLocation[b.visit_location]}{b.travel_area && ` · ${b.travel_area}`}</p>}
                  <p className="mt-1 text-sm">{b.consent_photos ? "Zgoda na zdjęcia zaznaczona" : "Bez zgody na zdjęcia"}</p>
                  {b.stylist_email_status === "failed" && <p className="text-sm text-destructive">Powiadomienie stylistki nie zostało wysłane.</p>}
                  {(b.stylist_email_status === "unknown" ||
                    (b.stylist_email_status === "sending" && Date.parse(b.created_at) <= Date.now() - emailReviewDelay)) &&
                    <p className="text-sm text-muted-foreground">Sprawdź firmową skrzynkę. Wynik wysyłki powiadomienia stylistki jest nieznany.</p>}
                  {b.message && <p className="mt-2 text-sm">{b.message}</p>}
                </div>
                {!b.closed_at && b.status !== "oczekuje" && b.confirmation_email_status === "failed" && (
                  <Button variant="outline" onClick={() => sendVisitDecision(b.id, b.status as "potwierdzone" | "odrzucone", true)}>Ponów wysyłkę e-maila</Button>
                )}
                {b.status !== "oczekuje" && b.confirmation_email_status === "sent" && <span>E-mail wysłany</span>}
                {sending && <span>Wysyłka w toku</span>}
                {review && <div className="space-y-2">
                  <p>Sprawdź dziennik poczty w Hostingerze. Wynik wysyłki jest nieznany.</p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" onClick={() => recordMailReview(b, true)}>Wysłano</Button>
                    <Button type="button" variant="outline" onClick={() => recordMailReview(b, false)}>Nie wysłano</Button>
                  </div>
                </div>}
                {b.closed_at && <span>Sprawa zakończona</span>}
                <select
                  disabled={!!b.closed_at || sending || review}
                  aria-label={`Status zgłoszenia ${b.name}`}
                  value={b.status}
                  onChange={async (e) => {
                    const status = e.target.value;
                    if (status === "potwierdzone" || status === "odrzucone") return sendVisitDecision(b.id, status, false);
                    setStatusError(null);
                    const { error } = await supabase.from("booking_requests").update({ confirmation_email_status: null, status: "oczekuje" }).eq("id", b.id).eq("status", b.status).is("closed_at", null).or("confirmation_email_status.is.null,confirmation_email_status.not.in.(sending,unknown)");
                    if (error) {
                      setStatusError(error.code === "23505"
                        ? "Ten termin ma już potwierdzone zgłoszenie."
                        : "Nie udało się zmienić statusu zgłoszenia.");
                    }
                    refresh();
                  }}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {statuses.map((s) => <option key={s} disabled={s === "potwierdzone" && (past || !b.slot_id) && b.status !== s}>{s}</option>)}
                </select>
                {canClose && (
                  <Button type="button" variant="outline" onClick={() => closeBooking(b)}>Zamknij sprawę</Button>
                )}
                {b.closed_at && (
                  <Button type="button" variant="outline" onClick={() => removeClosedBooking(b.id, b.status, b.consent_photos)}>
                    Usuń dane zgłoszenia
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </TabsContent>

      <TabsContent value="slots" className="space-y-6">
        {slots.isPending && <p role="status">Wczytywanie…</p>}
        {slots.isError && <p role="alert" className="text-destructive">Nie udało się pobrać terminów. <button type="button" className="underline" onClick={() => slots.refetch()}>Spróbuj ponownie</button></p>}
        <form onSubmit={addSlot} className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-[auto_1fr_auto] sm:items-end">
          <div className="space-y-2"><Label htmlFor="s-date">Dzień</Label><Input id="s-date" name="date" type="date" required /></div>
          <div className="space-y-2"><Label htmlFor="s-times">Godziny (oddzielone przecinkami)</Label><Input id="s-times" name="times" placeholder="17:00, 19:00" required /></div>
          <Button type="submit" className="rounded-full">Dodaj</Button>
        </form>
        {slotError && <p className="text-destructive" role="alert">{slotError}</p>}
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {slots.isSuccess && slots.data.length === 0 && <li className="p-4 text-muted-foreground">Brak przyszłych terminów.</li>}
          {slots.isSuccess && slots.data.map((s) => (
            <li key={s.id} className="flex items-center justify-between p-4">
              <span>{fmt(s.starts_at)} {s.is_booked && <span className="eyebrow ml-2">zajęty</span>}</span>
              <Button variant="ghost" size="icon" aria-label="Usuń termin" disabled={s.is_booked} onClick={async () => {
                setSlotError(null);
                const { data, error } = await supabase.from("slots").delete().eq("id", s.id).select("id").maybeSingle();
                if (error || !data) setSlotError("Nie udało się usunąć terminu. Sprawdź, czy został zajęty.");
                await refresh();
              }}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </TabsContent>

      <TabsContent value="messages" className="space-y-3">
        {messages.isPending && <p role="status">Wczytywanie…</p>}
        {messages.isError && <p role="alert" className="text-destructive">Nie udało się pobrać wiadomości. <button type="button" className="underline" onClick={() => messages.refetch()}>Spróbuj ponownie</button></p>}
        <p className="text-sm text-muted-foreground">Nowe pytania trafiają na firmowy adres e-mail. Tutaj są wiadomości ze starego formularza.</p>
        {messages.isSuccess && messages.data.length === 0 && <p className="text-muted-foreground">Brak wiadomości.</p>}
        {messages.isSuccess && messages.data.map((m) => (
          <article key={m.id} className="rounded-xl border border-border bg-card p-5">
            <p className="font-display text-xl">{m.name} · <a className="underline" href={`mailto:${m.email}`}>{m.email}</a></p>
            <p className="text-xs text-muted-foreground">{fmt(m.created_at)}</p>
            <p className="mt-2 text-sm">{m.message}</p>
          </article>
        ))}
      </TabsContent>
    </Tabs>
  );
}
