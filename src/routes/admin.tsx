// Panel stylistki: wolne terminy, zgłoszenia (statusy) i wiadomości.
// Dostęp tylko dla konta z rolą admin.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { pl } from "date-fns/locale";
import { Trash2 } from "lucide-react";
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
      ) : <Dashboard />}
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

const statuses = ["oczekuje", "potwierdzone", "odrzucone"] as const;

function Dashboard() {
  const qc = useQueryClient();
  const [statusError, setStatusError] = useState<string | null>(null);
  const slots = useQuery({
    queryKey: ["admin-slots"],
    queryFn: async () => (await supabase.from("slots").select("*").gte("starts_at", new Date().toISOString()).order("starts_at")).data ?? [],
  });
  const bookings = useQuery({
    queryKey: ["admin-bookings"],
    queryFn: async () => (await supabase.from("booking_requests").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const messages = useQuery({
    queryKey: ["admin-messages"],
    queryFn: async () => (await supabase.from("contact_messages").select("*").order("created_at", { ascending: false })).data ?? [],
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

  async function addSlot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const date = String(f.get("date"));
    const times = String(f.get("times")).split(/[,\s]+/).filter(Boolean);
    const rows = times.map((t) => ({ starts_at: new Date(`${date}T${t}`).toISOString() }));
    const { error } = await supabase.from("slots").upsert(rows, { onConflict: "starts_at", ignoreDuplicates: true });
    if (error) alert("Nie udało się dodać terminu.");
    form.reset();
    refresh();
  }

  return (
    <Tabs defaultValue="bookings">
      <TabsList className="mb-6">
        <TabsTrigger value="bookings">Zgłoszenia ({bookings.data?.length ?? 0})</TabsTrigger>
        <TabsTrigger value="slots">Terminy</TabsTrigger>
        <TabsTrigger value="messages">Wiadomości</TabsTrigger>
      </TabsList>

      <TabsContent value="bookings" className="space-y-3">
        {statusError && <p className="text-destructive" role="alert">{statusError}</p>}
        {bookings.data?.length === 0 && <p className="text-muted-foreground">Brak zgłoszeń.</p>}
        {bookings.data?.map((b) => (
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
                {b.message && <p className="mt-2 text-sm">{b.message}</p>}
              </div>
              {b.status !== "oczekuje" && b.confirmation_email_status === "failed" && (
                <Button variant="outline" onClick={() => sendVisitDecision(b.id, b.status as "potwierdzone" | "odrzucone", true)}>Ponów wysyłkę e-maila</Button>
              )}
              {b.status !== "oczekuje" && b.confirmation_email_status === "sent" && <span>E-mail wysłany</span>}
              {b.status !== "oczekuje" && b.confirmation_email_status === "sending" && <span>Wysyłka w toku</span>}
              <select
                disabled={b.confirmation_email_status === "sending"}
                aria-label={`Status zgłoszenia ${b.name}`}
                value={b.status}
                onChange={async (e) => {
                  const status = e.target.value;
                  if (status === "potwierdzone" || status === "odrzucone") return sendVisitDecision(b.id, status, false);
                  setStatusError(null);
                  const { error } = await supabase.from("booking_requests").update({ confirmation_email_status: null, status: "oczekuje" }).eq("id", b.id).or("confirmation_email_status.is.null,confirmation_email_status.neq.sending");
                  if (error) {
                    setStatusError(error.code === "23505"
                      ? "Ten termin ma już potwierdzone zgłoszenie."
                      : "Nie udało się zmienić statusu zgłoszenia.");
                  }
                  refresh();
                }}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                {statuses.map((s) => <option key={s}>{s}</option>)}
              </select>
              {b.confirmation_email_status !== "sending" && (
                b.status === "odrzucone" ||
                (b.slot_starts_at && new Date(b.slot_starts_at).getTime() < Date.now())
              ) && (
                <Button type="button" variant="outline" onClick={() => removeClosedBooking(b.id, b.status, b.consent_photos)}>
                  Usuń dane zgłoszenia
                </Button>
              )}
            </div>
          </article>
        ))}
      </TabsContent>

      <TabsContent value="slots" className="space-y-6">
        <form onSubmit={addSlot} className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-[auto_1fr_auto] sm:items-end">
          <div className="space-y-2"><Label htmlFor="s-date">Dzień</Label><Input id="s-date" name="date" type="date" required /></div>
          <div className="space-y-2"><Label htmlFor="s-times">Godziny (oddzielone przecinkami)</Label><Input id="s-times" name="times" placeholder="17:00, 19:00" required /></div>
          <Button type="submit" className="rounded-full">Dodaj</Button>
        </form>
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {slots.data?.length === 0 && <li className="p-4 text-muted-foreground">Brak przyszłych terminów.</li>}
          {slots.data?.map((s) => (
            <li key={s.id} className="flex items-center justify-between p-4">
              <span>{fmt(s.starts_at)} {s.is_booked && <span className="eyebrow ml-2">zajęty</span>}</span>
              <Button variant="ghost" size="icon" aria-label="Usuń termin" onClick={async () => { await supabase.from("slots").delete().eq("id", s.id); refresh(); }}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </TabsContent>

      <TabsContent value="messages" className="space-y-3">
        {messages.data?.length === 0 && <p className="text-muted-foreground">Brak wiadomości.</p>}
        {messages.data?.map((m) => (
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
