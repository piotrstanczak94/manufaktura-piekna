export const SHOW_PRICING = false;
export const SHOW_BOOKING = false;

export const brand = {
  name: "Manufaktura Spojrzenia i Gestu",
  tagline: "Stylizacja rzęs i paznokci",
  city: "Poznań",
  url: "https://spojrzenie-i-gest.pl",
  logo: "/images/logo.webp",
};

export const seo = {
  title: "Modelki do stylizacji paznokci i rzęs – Poznań | Manufaktura spojrzenia i gestu",
  description: "Szukam modelek: stylizacja paznokci Poznań (hybryda, żel, przedłużanie) i przedłużanie rzęs Poznań. Ciepła atmosfera, symboliczna opłata za materiały.",
  privacyTitle: "Polityka prywatności",
};

export const contact = {
  email: "mstanczak06@gmail.com",
  title: "Masz pytanie?",
  intro: "Napisz do mnie, jeśli chcesz zapytać o usługę, dojazd lub dostępność.",
  socialLinks: [
    { label: "Instagram", url: "https://www.instagram.com/mstanczak06/" },
    { label: "Facebook", url: "https://www.facebook.com/share/1J4sUbpftQ/?mibextid=wwXIfr" },
  ],
};

export const newBookingMessage = {
  subject: "Nowe zgłoszenie wizyty do rozpatrzenia",
  text: `Wpłynęło nowe zgłoszenie wizyty. Otwórz zakładkę „Zgłoszenia” w panelu stylistki, aby je potwierdzić lub odrzucić.\n\n${brand.url}/admin`,
};

export const bookingEligibility = {
  privacyNotice: "Dane wykorzystam do rozpatrzenia zgłoszenia i obsługi wizyty. Szczegóły znajdziesz w",
  adult: "Potwierdzam, że mam ukończone 18 lat. *",
  photos: "Zgadzam się na wykonanie zdjęć moich paznokci lub rzęs bez pokazywania twarzy i ich publikację na Instagramie, Facebooku lub w portfolio na stronie. Zgoda jest dobrowolna.",
};

export const privacy = {
  sections: [
    ["Administrator danych", "Polityka dotyczy strony spojrzenie-i-gest.pl i naboru modelek marki Manufaktura spojrzenia i gestu. Administratorką danych jest Marta Stańczak. Adres do korespondencji: Osiedle Stefana Batorego 17/40, 60-687 Poznań."],
    ["Zgłoszenie na wizytę", "Do rozpatrzenia zgłoszenia i kontaktu w sprawie wizyty przetwarzamy imię, telefon, e-mail, wybraną usługę, termin i miejsce wizyty. Przy dojeździe potrzebujemy również dzielnicy lub miejscowości. Dodatkową wiadomość możesz zostawić opcjonalnie. Bez wymaganych danych formularz nie przyjmie zgłoszenia. Podstawą jest podjęcie działań na Twoją prośbę przed umówieniem wizyty, a po jej umówieniu realizacja usługi (art. 6 ust. 1 lit. b RODO). Decyzję podejmuje stylistka, a system automatycznie wysyła ją e-mailem."],
    ["Kontakt e-mail", "Gdy piszesz na firmową skrzynkę, otrzymujemy Twój adres e-mail, treść wiadomości i dane, które w niej podasz. Używamy ich do odpowiedzi i prowadzenia korespondencji. Podstawą jest uzasadniony interes administratorki polegający na odpowiadaniu na zapytania (art. 6 ust. 1 lit. f RODO)."],
    ["Zdjęcia prac", "Formularz zawiera osobną zgodę na wykonanie i publikację zdjęć prac w portfolio i mediach społecznościowych marki (art. 6 ust. 1 lit. a RODO). Zgoda jest dobrowolna, a jej brak nie wpływa na udział w naborze. Zdjęcia bez twarzy mogą pojawić się na Instagramie, Facebooku i w portfolio na stronie. Zgodę możesz wycofać, pisząc na adres podany poniżej. Wycofanie zgody nie wpływa na zgodność z prawem wcześniejszego przetwarzania."],
    ["Okres przechowywania", "Dane zgłoszenia usuwamy po zakończeniu wizyty albo po zamknięciu sprawy, jeśli wizyta się nie odbędzie. Korespondencję usuwamy po załatwieniu sprawy. Dane niezbędne do wykonania obowiązku prawnego przechowujemy przez okres wymagany przepisami. Zdjęcia pozostają opublikowane do wycofania zgody albo do wcześniejszego usunięcia przez administratorkę. W okresie publikacji przechowujemy informacje potrzebne do wykazania zgody oddzielnie od zgłoszenia."],
    ["Dostawcy i przekazywanie danych", "Stronę i panel stylistki obsługuje Cloudflare. Do kontaktu oraz wysyłki powiadomień i decyzji dotyczących wizyty korzystamy z Gmaila. Po zgłoszeniu stylistka otrzymuje powiadomienie bez danych klientki. Wiadomość z decyzją zawiera informacje o zgłoszonej usłudze i terminie. Główna baza zgłoszeń Cloudflare D1 jest objęta jurysdykcją UE. Zdjęcia publikowane na Instagramie lub Facebooku trafiają do Meta i są dostępne dla odbiorców tych usług. Dostawcy mogą przetwarzać dane poza EOG. Informacje o stosowanych zabezpieczeniach, w tym standardowych klauzulach umownych, można uzyskać u administratorki."],
    ["Dane techniczne", "Strona pobiera czcionki z Google Fonts. Przy tym połączeniu przeglądarka przekazuje Google m.in. adres IP. Panel stylistki korzysta z pliku cookie sesji Cloudflare Access. Kod strony nie zawiera narzędzi analitycznych ani reklamowych. Formularz korzysta z Cloudflare Turnstile, który analizuje sygnały techniczne przeglądarki, aby odróżniać użytkowników od botów. Aby ograniczyć spam, przez okres do kolejnego zgłoszenia po zakończeniu bieżącego okna limitu przechowujemy licznik i skrót adresu e-mail. Podstawą jest uzasadniony interes administratorki polegający na ochronie formularza i dostępności strony (art. 6 ust. 1 lit. f RODO)."],
    ["Twoje prawa", "W zależności od podstawy przetwarzania możesz żądać dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania lub przeniesienia, wnieść sprzeciw oraz wycofać zgodę. Masz też prawo złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych."],
  ],
  contactTitle: "Kontakt w sprawie danych",
};

export const nav = [
  { id: "o-mnie", label: "O mnie" },
  { id: "uslugi", label: "Usługi" },
  { id: "portfolio", label: "Portfolio" },
  { id: "jak-to-dziala", label: "Jak to działa" },
  { id: "zasady", label: "Zasady" },
  { id: "terminy", label: "Terminy" },
  { id: "faq", label: "FAQ" },
  { id: "kontakt", label: "Kontakt" },
];

export const hero = {
  title: "Szukam modelek do stylizacji paznokci i rzęs",
  subtitle:
    "Zapraszam do mojego domowego studia w Poznaniu. Dojeżdżam też do klientek w Poznaniu i okolicach.",
  primaryCta: "Sprawdź wolne terminy",
  secondaryCta: "Zobacz prace",
};

export const steps = [
  {
    title: "Wybór terminu i usługi",
    text: "Wystarczy wybrać wolny termin w kalendarzu i wypełnić krótki formularz.",
  },
  {
    title: "Potwierdzenie wizyty",
    text: "Po rozpatrzeniu zgłoszenia wyślę decyzję na adres e-mail podany w formularzu.",
  },
  {
    title: "Stylizacja i zdjęcia",
    text: "Spokojna wizyta i efekt dopasowany do dłoni lub oka. Zdjęcia wykonuję za Twoją zgodą.",
  },
];

const materialFee = "50–80 zł";

export const bookingIntro = `Opłata za materiały wynosi ${materialFee}, zależnie od wybranej usługi. Po wybraniu terminu i wysłaniu zgłoszenia otrzymasz decyzję e-mailem.`;

export const rules = [
  {
    title: "Symboliczna opłata za materiały",
    text: `${materialFee} od osoby. Dokładną kwotę podam przed wizytą.`,
  },
  {
    title: "Brak wymagań wobec modelek",
    text: "Nie trzeba mieć idealnych paznokci ani rzęs, doświadczenia przed obiektywem czy określonego wyglądu.",
  },
  {
    title: "Zgoda na zdjęcia",
    text: "Nabór jest dla pełnoletnich. Zgoda na wykonanie i publikację zdjęć jest dobrowolna.",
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

export const visitLocation = {
  label: "Miejsce wizyty *",
  studio: "U stylistki w domowym studiu",
  mobile: "Z dojazdem do klientki",
  area: "Dzielnica Poznania lub pobliska miejscowość *",
  suggestions: [
    "Jeżyce",
    "Grunwald",
    "Wilda",
    "Winogrady",
    "Rataje",
    "Piątkowo",
    "Luboń",
    "Suchy Las",
  ],
  hint: "Wybierz podpowiedź lub wpisz własną nazwę, np. Jeżyce, Luboń lub Suchy Las.",
};

export const bookingEmailLabel = "E-mail *";

export const serviceOptions = [
  "Manicure hybrydowy",
  "Manicure japoński",
  "Manicure żelowy",
  "Przedłużanie paznokci",
  "Przedłużanie rzęs",
];

export const bookingFeedback = {
  unavailable: "Ten termin nie jest już dostępny.",
  rateLimited: "Zbyt wiele zgłoszeń. Spróbuj ponownie za kilka minut.",
  verificationLoading: "Ładowanie zabezpieczenia formularza…",
  verificationFailed: "Nie udało się potwierdzić weryfikacji. Spróbuj ponownie.",
  verificationWidgetFailed: "Zabezpieczenie formularza nie mogło dokończyć weryfikacji. Ponów weryfikację.",
  verificationUnavailable: "Weryfikacja jest chwilowo niedostępna.",
  retryVerification: "Ponów weryfikację",
  contactByEmail: "Napisz e-mailem",
  noSlots: "Aktualnie brak wolnych terminów.",
  ask: "Zapytaj e-mailem o kolejny termin",
  emailSubject: "Pytanie o wolne terminy",
  received: "Dziękuję za zgłoszenie!",
  pending: "Zgłoszenie czeka na decyzję stylistki.",
  emailNotice: "Decyzję o przyjęciu wizyty wyślę na adres",
};

export type PortfolioItem = { src: string; alt: string; caption: string };
export const portfolio: PortfolioItem[] = [
  { src: "/images/manicure-japonski-po.webp", alt: "Naturalne paznokcie z połyskiem po manicure japońskim", caption: "Manicure japoński" },
  { src: "/images/manicure-hybrydowy-po.webp", alt: "Jasna stylizacja hybrydowa z drobinkami", caption: "Manicure hybrydowy" },
  { src: "/images/przedluzanie-zelowe-po.webp", alt: "Przedłużone paznokcie w odcieniu pudrowego różu", caption: "Przedłużanie żelowe" },
  { src: "/images/pedicure-po.webp", alt: "Paznokcie stóp po pedicure w jasnym odcieniu różu", caption: "Pedicure" },
  { src: "/images/rzesy-1-po.webp", alt: "Ciemne, podkręcone rzęsy po aplikacji", caption: "Stylizacja rzęs – pierwsza praca" },
  { src: "/images/rzesy-2-po.webp", alt: "Linia rzęs po aplikacji na obu powiekach", caption: "Stylizacja rzęs – druga praca" },
  { src: "/images/rzesy-2-po-drugie-ujecie.webp", alt: "Drugie ujęcie tej samej stylizacji w innym świetle", caption: "Stylizacja rzęs – dodatkowe ujęcie" },
];

export const beforeAfter = [
  { before: "/images/manicure-japonski-przed.webp", after: "/images/manicure-japonski-po.webp", caption: "Manicure japoński – przed i po" },
  { before: "/images/manicure-hybrydowy-przed.webp", after: "/images/manicure-hybrydowy-po.webp", caption: "Manicure hybrydowy – przed i po" },
  { before: "/images/przedluzanie-zelowe-przed.webp", after: "/images/przedluzanie-zelowe-po.webp", caption: "Przedłużanie żelowe – przed i po" },
  { before: "/images/pedicure-przed.webp", after: "/images/pedicure-po.webp", caption: "Pedicure – przed i po" },
  { before: "/images/rzesy-1-przed.webp", after: "/images/rzesy-1-po.webp", caption: "Pierwsza stylizacja rzęs – przed i po", ratio: "884 / 344" },
  { before: "/images/rzesy-2-przed.webp", after: "/images/rzesy-2-po.webp", caption: "Druga stylizacja rzęs – przed i po", ratio: "4 / 1" },
];

export const nailArtSamples: PortfolioItem = {
  src: "/images/wzornik-zdobien.webp",
  alt: "Wachlarz wzorników z ręcznie malowanymi motywami roślinnymi, kokardkami i świątecznymi zdobieniami",
  caption: "Wzory malowane na paznokciach",
};

export const certificates: {
  src: string;
  course: string;
  organizer: string;
  year: string;
}[] = [];

export const about = {
  title: "Cześć, jestem Marta",
  paragraphs: [
    "Buduję portfolio stylizacji paznokci i rzęs. Zapraszam modelki do domowego studia lub umawiania się na wizytę z dojazdem. Przed stylizacją ustalamy wspólnie efekt, a po wizycie fotografuję swoją pracę.",
  ],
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
    a: "W domowym studiu w Poznaniu lub z dojazdem w Poznaniu i okolicach. Dokładny adres przekazuję przy potwierdzeniu wizyty.",
  },
  {
    q: "Co jeśli trzeba odwołać termin?",
    a: "Wystarczy dać znać jak najwcześniej – telefonicznie lub wiadomością. Wspólnie ustalimy inny termin.",
  },
  {
    q: "Czy zdjęcia są publikowane?",
    a: "Za Twoją zgodą zdjęcia paznokci lub rzęs bez twarzy mogą trafić na Instagram, Facebook lub do portfolio na stronie.",
  },
  {
    q: "Czy można zrezygnować ze zdjęć do portfolio?",
    a: "Tak. Możesz zgłosić się bez zgody na zdjęcia. Jeśli zmienisz zdanie po jej udzieleniu, napisz na firmowy adres e-mail.",
  },
];

export const pricing = [
  { name: "Manicure hybrydowy", price: "— zł" },
  { name: "Stylizacja żelowa", price: "— zł" },
  { name: "Przedłużanie rzęs", price: "— zł" },
];

export type VisitDecision = "potwierdzone" | "odrzucone";

export function visitDecisionMessage(
  service: string,
  when: string,
  status: VisitDecision,
) {
  if (status === "odrzucone")
    return {
      subject: `Odmowa rezerwacji · ${service} · ${when}`,
      text: `Dzień dobry!\n\nNiestety nie mogę przyjąć wizyty w poniższym terminie. Przepraszam za tę sytuację i za niedogodności związane ze zmianą planów.\n\nUsługa: ${service}\nTermin: ${when}\n\nJeśli odpowiadałby inny termin, proszę o odpowiedź na tę wiadomość.\n\nPozdrawiam serdecznie,\nMarta\n${brand.name}`,
    };
  return {
    subject: `Potwierdzenie wizyty · ${service} · ${when}`,
    text: `Dzień dobry!\n\nPotwierdzam wizytę.\n\nUsługa: ${service}\nTermin: ${when}\n\nGdyby trzeba było zmienić termin, wystarczy odpowiedzieć na tę wiadomość.\n\nDo zobaczenia!\nMarta\n${brand.name}`,
  };
}
