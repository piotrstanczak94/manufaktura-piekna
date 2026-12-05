import { createFileRoute, Link } from "@tanstack/react-router";
import { brand } from "@/content/siteContent";

export const Route = createFileRoute("/polityka-prywatnosci")({
  head: () => ({
    meta: [
      { title: "Polityka prywatności | Manufaktura spojrzenia i gestu" },
      { name: "description", content: "Zasady przetwarzania danych osobowych i publikacji zdjęć – Manufaktura spojrzenia i gestu, Poznań." },
      { property: "og:title", content: "Polityka prywatności | Manufaktura spojrzenia i gestu" },
      { property: "og:description", content: "Zasady przetwarzania danych osobowych i publikacji zdjęć." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

// TODO: uzupełnić wszystkie pola w [nawiasach] i skonsultować treść przed publikacją.
function Privacy() {
  const sections: [string, React.ReactNode][] = [
    ["1. Administrator danych", `Administratorem danych jest [imię i nazwisko], prowadząca działalność nierejestrowaną pod marką „${brand.name}”.`],
    ["2. Cel i zakres przetwarzania", "Dane (imię, telefon, e-mail, wybrana usługa, treść wiadomości) przetwarzane są w celu kontaktu i umówienia wizyty – na podstawie zgody (art. 6 ust. 1 lit. a RODO)."],
    ["3. Publikacja zdjęć", "Za zgodą osoby wykonywane są zdjęcia paznokci i/lub rzęs, publikowane w portfolio na stronie i w mediach społecznościowych marki (Instagram, Facebook). Twarz nie jest publikowana bez odrębnej zgody. Zgodę można wycofać w każdej chwili – zdjęcia zostaną usunięte w rozsądnym terminie."],
    ["4. Okres przechowywania", "Dane ze zgłoszeń przechowywane są do czasu realizacji wizyty, nie dłużej niż [12 miesięcy], lub do wycofania zgody."],
    ["5. Odbiorcy danych", "Dane przechowywane są u dostawcy usług hostingowych i bazy danych [nazwa dostawcy]. Nie są sprzedawane ani udostępniane w celach marketingowych."],
    ["6. Prawa osoby", "Przysługuje prawo dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania, przenoszenia, wycofania zgody oraz wniesienia skargi do Prezesa UODO."],
    ["7. Pliki cookies", "Strona nie używa analityki ani cookies marketingowych – jedynie niezbędne pliki techniczne."],
    ["8. Kontakt", <Link to="/" hash="formularz-kontaktowy" className="underline">Formularz kontaktowy</Link>],
  ];
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <Link to="/" className="eyebrow">← Strona główna</Link>
      <h1 className="mt-6 text-5xl">Polityka prywatności</h1>
      <div className="gold-rule mt-5 w-16" aria-hidden />
      <div className="mt-10 space-y-8">
        {sections.map(([h, t]) => (
          <section key={h}>
            <h2 className="text-2xl">{h}</h2>
            <p className="mt-2 text-muted-foreground">{t}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
