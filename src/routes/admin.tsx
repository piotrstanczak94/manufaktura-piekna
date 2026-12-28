import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { pl } from "date-fns/locale";
import { Trash2 } from "lucide-react";
import { visitLocation } from "@/content/siteContent";
import {
  dashboard,
  editBooking,
  editCalendar,
  type BookingAction,
} from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Panel stylistki | Manufaktura" },
      {
        name: "description",
        content: "Panel administracyjny – terminy i zgłoszenia.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Panel stylistki | Manufaktura" },
      { property: "og:description", content: "Panel administracyjny." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

const fmt = (d: string) =>
  format(new Date(d), "EEE d MMM yyyy, HH:mm", { locale: pl });

const emailReviewDelay = 180_000;
const statuses = ["oczekuje", "potwierdzone", "odrzucone"] as const;
type DashboardData = NonNullable<Awaited<ReturnType<typeof dashboard>>>;
type Booking = DashboardData["bookings"][number];
type Decision = Exclude<Booking["status"], "oczekuje">;

function AdminPage() {
  const panel = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => dashboard(),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.bookings.some(
        (booking) =>
          (booking.confirmation_email_status === "sending" &&
            !booking.needs_mail_review) ||
          (booking.stylist_email_status === "sending" &&
            Date.parse(booking.created_at) > Date.now() - emailReviewDelay),
      )
        ? 10_000
        : false,
  });

  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <Link to="/" className="eyebrow">
            ← Strona
          </Link>
          <h1 className="mt-2 text-4xl">Panel stylistki</h1>
        </div>
        {panel.data && (
          <Button asChild variant="outline" className="rounded-full">
            <a href="/cdn-cgi/access/logout">Wyloguj</a>
          </Button>
        )}
      </div>
      {panel.isPending ? (
        <p>Sprawdzanie uprawnień…</p>
      ) : panel.isError ? (
        <p className="text-destructive" role="alert">
          Nie udało się sprawdzić uprawnień. Odśwież stronę.
        </p>
      ) : !panel.data ? (
        <p className="text-destructive">To konto nie ma dostępu do panelu.</p>
      ) : (
        <Dashboard
          data={panel.data}
          refresh={async () => {
            await panel.refetch();
          }}
        />
      )}
    </main>
  );
}

function Dashboard({
  data,
  refresh,
}: {
  data: DashboardData;
  refresh: () => Promise<void>;
}) {
  const [slotError, setSlotError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const { slots, bookings, messages } = data;

  async function updateBooking(action: BookingAction, errorMessage: string) {
    setStatusError(null);
    try {
      if (!(await editBooking({ data: action }))) setStatusError(errorMessage);
    } catch (error) {
      setStatusError(error instanceof Error ? error.message : errorMessage);
    } finally {
      await refresh();
    }
  }

  async function retryDecision(booking: Booking, status: Decision) {
    if (!booking.email_attempt_id) return;
    await updateBooking(
      {
        type: "retryMail",
        id: booking.id,
        status,
        attempt: booking.email_attempt_id,
      },
      "Sprawdź stan wysyłki.",
    );
  }

  async function removeClosedBooking(booking: Booking) {
    const photoReminder = booking.consent_photos
      ? "\n\nJeśli zdjęcia są publikowane, najpierw zachowaj oddzielnie zapis zgody powiązany z tymi zdjęciami."
      : "";
    if (
      !window.confirm(
        "Usuń dane zakończonego zgłoszenia? Tej operacji nie można cofnąć." +
          photoReminder,
      )
    )
      return;
    await updateBooking(
      { type: "delete", id: booking.id },
      "Nie udało się usunąć zgłoszenia. Sprawdź jego aktualny status.",
    );
  }

  async function closeBooking(booking: Booking) {
    if (
      !window.confirm(
        "Czy sprawa jest zakończona? Zakończonego zgłoszenia nie można ponownie otworzyć.",
      )
    )
      return;
    await updateBooking(
      { type: "close", id: booking.id, status: booking.status },
      "Nie udało się zamknąć zgłoszenia. Sprawdź jego aktualny stan.",
    );
  }

  async function recordMailReview(booking: Booking, delivered: boolean) {
    if (
      !booking.email_attempt_id ||
      !window.confirm(
        delivered
          ? "Czy folder Wysłane w Gmailu potwierdza wysłanie wiadomości?"
          : "Czy sprawdzenie poczty potwierdza, że wiadomość nie została wysłana? Po zapisaniu będzie można ręcznie ponowić wysyłkę.",
      )
    )
      return;
    await updateBooking(
      {
        type: "reviewMail",
        id: booking.id,
        attempt: booking.email_attempt_id,
        outcome: delivered ? "sent" : "failed",
      },
      "Nie udało się zapisać wyniku. Sprawdź aktualny stan wysyłki.",
    );
  }

  async function addSlot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const date = String(f.get("date"));
    const times = String(f.get("times"))
      .split(/[,\s]+/)
      .filter(Boolean);
    setSlotError(null);
    const parsed = times.map((time) => new Date(`${date}T${time}`));
    if (
      !parsed.length ||
      parsed.some(
        (time) =>
          !Number.isFinite(time.getTime()) || time.getTime() <= Date.now(),
      )
    ) {
      setSlotError("Wpisz przyszłe godziny w formacie GG:MM.");
      return;
    }
    try {
      await editCalendar({
        data: { type: "add", dates: parsed.map((time) => time.toISOString()) },
      });
      form.reset();
    } catch {
      setSlotError("Nie udało się dodać terminu.");
    }
    await refresh();
  }

  return (
    <Tabs defaultValue="bookings">
      <TabsList className="mb-6">
        <TabsTrigger value="bookings">
          Zgłoszenia{` (${bookings.length})`}
        </TabsTrigger>
        <TabsTrigger value="slots">Terminy</TabsTrigger>
        <TabsTrigger value="messages">Archiwum wiadomości</TabsTrigger>
      </TabsList>

      <TabsContent value="bookings" className="space-y-3">
        {statusError && (
          <p className="text-destructive" role="alert">
            {statusError}
          </p>
        )}
        {bookings.length === 0 && (
          <p className="text-muted-foreground">Brak zgłoszeń.</p>
        )}
        {bookings.map((b) => {
          const review = Boolean(b.needs_mail_review);
          const sending = b.confirmation_email_status === "sending" && !review;
          const past = Date.parse(b.slot_starts_at) <= Date.now();
          const canClose = Boolean(b.can_close);
          return (
            <article
              key={b.id}
              className="rounded-xl border border-border bg-card p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-xl">
                    {b.name} · {b.service}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {b.slot_starts_at ? fmt(b.slot_starts_at) : "—"} · tel.{" "}
                    <a className="underline" href={`tel:${b.phone}`}>
                      {b.phone}
                    </a>
                    {b.email && <> · {b.email}</>}
                  </p>
                  {b.visit_location && (
                    <p className="mt-1 break-words text-sm">
                      {visitLocation[b.visit_location]}
                      {b.travel_area && ` · ${b.travel_area}`}
                    </p>
                  )}
                  <p className="mt-1 text-sm">
                    {b.consent_photos
                      ? "Zgoda na zdjęcia zaznaczona"
                      : "Bez zgody na zdjęcia"}
                  </p>
                  {b.stylist_email_status === "failed" && (
                    <p className="text-sm text-destructive">
                      Powiadomienie stylistki nie zostało wysłane.
                    </p>
                  )}
                  {(b.stylist_email_status === "unknown" ||
                    (b.stylist_email_status === "sending" &&
                      Date.parse(b.created_at) <=
                        Date.now() - emailReviewDelay)) && (
                    <p className="text-sm text-muted-foreground">
                      Sprawdź Gmaila. Wynik wysyłki powiadomienia stylistki jest
                      nieznany.
                    </p>
                  )}
                  {b.message && <p className="mt-2 text-sm">{b.message}</p>}
                </div>
                {!b.closed_at &&
                  b.status !== "oczekuje" &&
                  b.confirmation_email_status === "failed" && (
                    <Button
                      variant="outline"
                      onClick={() => retryDecision(b, b.status as Decision)}
                    >
                      Ponów wysyłkę e-maila
                    </Button>
                  )}
                {b.status !== "oczekuje" &&
                  b.confirmation_email_status === "sent" && (
                    <span>E-mail wysłany</span>
                  )}
                {sending && <span>Wysyłka w toku</span>}
                {review && (
                  <div className="space-y-2">
                    <p>
                      Sprawdź folder Wysłane w Gmailu. Wynik wysyłki jest
                      nieznany.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => recordMailReview(b, true)}
                      >
                        Wysłano
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => recordMailReview(b, false)}
                      >
                        Nie wysłano
                      </Button>
                    </div>
                  </div>
                )}
                {b.closed_at && <span>Sprawa zakończona</span>}
                <select
                  disabled={!!b.closed_at || sending || review}
                  aria-label={`Status zgłoszenia ${b.name}`}
                  value={b.status}
                  onChange={async (e) => {
                    const status = statuses.find(
                      (item) => item === e.target.value,
                    );
                    if (status)
                      await updateBooking(
                        {
                          type: "status",
                          id: b.id,
                          previous: b.status,
                          status,
                        },
                        "Nie udało się zmienić statusu zgłoszenia. Sprawdź aktualną dostępność terminu.",
                      );
                  }}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {statuses.map((s) => (
                    <option
                      key={s}
                      disabled={
                        s === "potwierdzone" &&
                        (past || !b.slot_id) &&
                        b.status !== s
                      }
                    >
                      {s}
                    </option>
                  ))}
                </select>
                {canClose && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => closeBooking(b)}
                  >
                    Zamknij sprawę
                  </Button>
                )}
                {b.closed_at && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => removeClosedBooking(b)}
                  >
                    Usuń dane zgłoszenia
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </TabsContent>

      <TabsContent value="slots" className="space-y-6">
        <form
          onSubmit={addSlot}
          className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-[auto_1fr_auto] sm:items-end"
        >
          <div className="space-y-2">
            <Label htmlFor="s-date">Dzień</Label>
            <Input id="s-date" name="date" type="date" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="s-times">Godziny (oddzielone przecinkami)</Label>
            <Input
              id="s-times"
              name="times"
              placeholder="17:00, 19:00"
              required
            />
          </div>
          <Button type="submit" className="rounded-full">
            Dodaj
          </Button>
        </form>
        {slotError && (
          <p className="text-destructive" role="alert">
            {slotError}
          </p>
        )}
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {slots.length === 0 && (
            <li className="p-4 text-muted-foreground">
              Brak przyszłych terminów.
            </li>
          )}
          {slots.map((s) => (
            <li key={s.id} className="flex items-center justify-between p-4">
              <span>
                {fmt(s.starts_at)}{" "}
                {Boolean(s.is_booked) && (
                  <span className="eyebrow ml-2">zajęty</span>
                )}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Usuń termin"
                disabled={Boolean(s.is_booked)}
                onClick={async () => {
                  setSlotError(null);
                  try {
                    if (
                      !(await editCalendar({
                        data: { type: "remove", id: s.id },
                      }))
                    ) {
                      setSlotError(
                        "Nie udało się usunąć terminu. Sprawdź, czy został zajęty.",
                      );
                    }
                  } catch {
                    setSlotError("Nie udało się usunąć terminu.");
                  }
                  await refresh();
                }}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </TabsContent>

      <TabsContent value="messages" className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Nowe pytania trafiają na firmowy adres e-mail. Tutaj są wiadomości ze
          starego formularza.
        </p>
        {messages.length === 0 && (
          <p className="text-muted-foreground">Brak wiadomości.</p>
        )}
        {messages.map((m) => (
          <article
            key={m.id}
            className="rounded-xl border border-border bg-card p-5"
          >
            <p className="font-display text-xl">
              {m.name} ·{" "}
              <a className="underline" href={`mailto:${m.email}`}>
                {m.email}
              </a>
            </p>
            <p className="text-xs text-muted-foreground">{fmt(m.created_at)}</p>
            <p className="mt-2 text-sm">{m.message}</p>
          </article>
        ))}
      </TabsContent>
    </Tabs>
  );
}
