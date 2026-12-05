/**
 * ============================================================
 *  CAŁA EDYTOWALNA TREŚĆ STRONY
 *  Zmieniaj teksty, linki, listy i zdjęcia tylko tutaj.
 * ============================================================
 */

// --- Flagi funkcji "na później" -------------------------------
// TODO: włączyć, gdy pojawi się cennik / pełna rezerwacja online.
export const SHOW_PRICING = false;
export const SHOW_BOOKING = false;

export const brand = {
  name: "Manufaktura spojrzenia i gestu",
  tagline: "Stylizacja rzęs i paznokci",
  city: "Poznań",
  logo: "/images/logo.webp",
};

// TODO: uzupełnić prawdziwe dane kontaktowe
export const contact = {
  areaText: "W domowym studiu oraz z dojazdem do klientek na terenie Poznania",
  // TODO: adres studia – NIE wyświetlany publicznie na razie
  // address: "ul. ..., Poznań",
};

export const nav = [
  { id: "jak-to-dziala", label: "Jak to działa" },
  { id: "zasady", label: "Zasady" },
  { id: "uslugi", label: "Usługi" },
  { id: "portfolio", label: "Portfolio" },
  { id: "o-mnie", label: "O mnie" },
  { id: "terminy", label: "Terminy" },
  { id: "faq", label: "FAQ" },
  { id: "kontakt", label: "Kontakt" },
];

export const hero = {
  title: "Szukam modelek do stylizacji paznokci i rzęs",
  subtitle:
    "Profesjonalna stylizacja w ciepłej, kameralnej atmosferze w Poznaniu. Każdą wizytę traktuję indywidualnie – z uważnością, spokojem i dbałością o detal.",
  fee: "50–80 zł za materiały",
  primaryCta: "Sprawdź wolne terminy",
  secondaryCta: "Zobacz prace",
};

export const steps = [
  { title: "Wybór terminu i usługi", text: "Wystarczy wybrać wolny termin w kalendarzu i wypełnić krótki formularz." },
  { title: "Potwierdzenie wizyty", text: "Po rozpatrzeniu zgłoszenia wyślę decyzję na adres e-mail podany w formularzu." },
  { title: "Stylizacja i zdjęcia", text: "Spokojna wizyta, efekt dopasowany do dłoni lub oka i kilka zdjęć do portfolio." },
];

export const rules = [
  {
    title: "Symboliczna opłata za materiały",
    text: "50–80 zł od osoby. Finalna kwota zależy od wybranej usługi i zostanie podana przed wizytą.",
  },
  {
    title: "Brak wymagań wobec modelek",
    text: "Nie trzeba mieć idealnych paznokci ani rzęs, doświadczenia przed obiektywem czy określonego wyglądu.",
  },
  {
    title: "Zgoda na zdjęcia",
    text: "Warunkiem współpracy jest zgoda na wykonanie i publikację zdjęć paznokci lub rzęs (bez twarzy, jeśli to ważne – wystarczy powiedzieć).",
  },
];

export const services = [
  {
    key: "paznokcie",
    title: "Paznokcie",
    text: "Starannie przygotowana płytka, trwały kolor i forma dopasowana do dłoni.",
    items: ["Manicure hybrydowy", "Stylizacja żelowa", "Przedłużanie paznokci"],
  },
  {
    key: "rzesy",
    title: "Rzęsy",
    text: "Lekkie, naturalnie wyglądające rzęsy dobrane do kształtu oka i oczekiwanego efektu.",
    items: ["Przedłużanie rzęs"],
  },
];

// Lista usług w formularzu zgłoszenia
export const bookingEmailLabel = "E-mail *";

export const serviceOptions = [
  "Manicure hybrydowy",
  "Stylizacja żelowa",
  "Przedłużanie paznokci",
  "Przedłużanie rzęs",
];

export const bookingFeedback = {
  noSlots: "Aktualnie brak wolnych terminów.",
  ask: "Zapytaj o kolejny termin",
  received: "Dziękuję za zgłoszenie!",
  pending: "Zgłoszenie czeka na decyzję stylistki.",
  emailNotice: "Decyzję o przyjęciu wizyty wyślę na adres",
};

export type PortfolioItem = { src: string; alt: string; caption: string };
export const portfolio: PortfolioItem[] = [
  { src: "/images/manicure-japonski.webp", alt: "Paznokcie modelki – manicure japoński", caption: "Manicure japoński" },
];

export const beforeAfter = [
  { before: "/images/manicure-japonski-przed.webp", after: "/images/manicure-japonski-po.webp", caption: "Manicure japoński – przed i po" },
];

export const certificates: { src: string; course: string; organizer: string; year: string }[] = [];

export const about = {
  title: "Cześć, jestem Marta",
  paragraphs: ["W Poznaniu buduję portfolio stylizacji paznokci i rzęs. Zapraszam modelki do domowego studia lub umawiam się na wizytę z dojazdem. Przed stylizacją ustalamy wspólnie efekt, a po wizycie fotografuję swoją pracę."],
};

export const faq = [
  {
    q: "Jak wygląda wizyta?",
    a: "Na początku krótka rozmowa o oczekiwanym efekcie, potem stylizacja w spokojnej atmosferze, a na koniec kilka zdjęć wykonanych telefonem.",
  },
  {
    q: "Ile trwa wizyta?",
    a: "Zwykle od 1,5 do 3 godzin – zależnie od usługi. Jako początkująca stylistka wolę pracować dokładnie niż szybko.",
  },
  {
    q: "Gdzie odbywa się stylizacja?",
    a: "W domowym studiu w Poznaniu lub z dojazdem na terenie Poznania. Dokładny adres przekazuję przy potwierdzeniu wizyty.",
  },
  {
    q: "Co jeśli trzeba odwołać termin?",
    a: "Wystarczy dać znać jak najwcześniej – telefonicznie lub wiadomością. Wspólnie ustalimy inny termin.",
  },
  {
    q: "Czy zdjęcia są publikowane?",
    a: "Tak – zdjęcia paznokci lub rzęs trafiają do portfolio oraz mediów społecznościowych marki. Twarz nie musi być widoczna.",
  },
  {
    q: "Czy można zrezygnować ze zdjęć do portfolio?",
    a: "Zgoda na zdjęcia jest warunkiem współpracy modelkowej, bo właśnie z nich powstaje portfolio. Zgodę można później wycofać – usunę wtedy opublikowane zdjęcia.",
  },
];

// Placeholder cennika – nieużywany, dopóki SHOW_PRICING = false
export const pricing = [
  { name: "Manicure hybrydowy", price: "— zł" },
  { name: "Stylizacja żelowa", price: "— zł" },
  { name: "Przedłużanie rzęs", price: "— zł" },
];

export type VisitDecision = "potwierdzone" | "odrzucone";

export function visitDecisionMessage(service: string, when: string, status: VisitDecision) {
  if (status === "odrzucone") return {
    subject: `Odmowa rezerwacji · ${service} · ${when}`,
    text: `Dzień dobry!\n\nNiestety nie mogę przyjąć wizyty w poniższym terminie. Przepraszam za tę sytuację i za niedogodności związane ze zmianą planów.\n\nUsługa: ${service}\nTermin: ${when}\n\nJeśli odpowiadałby inny termin, proszę o odpowiedź na tę wiadomość.\n\nPozdrawiam serdecznie,\nMarta\n${brand.name}`,
  };
  return {
    subject: `Potwierdzenie wizyty · ${service} · ${when}`,
    text: `Dzień dobry!\n\nPotwierdzam wizytę.\n\nUsługa: ${service}\nTermin: ${when}\n\nGdyby trzeba było zmienić termin, wystarczy odpowiedzieć na tę wiadomość.\n\nDo zobaczenia!\nMarta\n${brand.name}`,
  };
}
