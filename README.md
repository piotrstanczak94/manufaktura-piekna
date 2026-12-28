# Manufaktura spojrzenia i gestu

Aplikacja TanStack Start i Nitro z repozytorium `manufaktura-piekna` działa na Cloudflare Workers. Formularz rezerwacji zapisuje zgłoszenia w D1. Zgłoszenie czeka na decyzję Marty. Baza pozwala potwierdzić tylko jedno zgłoszenie na dany termin. Panel wymaga sesji Cloudflare Access i roli `admin` w D1. Kontakt działa przez dotychczasowe odnośniki do firmowej poczty i mediów społecznościowych. Zdjęcia WebP znajdują się w `public/images/`.

## Praca lokalna

```sh
nvm use
npm ci
npm test
npm run test:db
npm run typecheck
npm run lint
npm run build
npm run dev
```

Użyj Node.js 24 z `.nvmrc` lub Node.js 22.22+. Jeśli wersji z `.nvmrc` brakuje, uruchom `nvm install`. Serwer deweloperski pod `http://127.0.0.1:8080` zapisuje dane testowe w `.manufaktura.sqlite`. Testy bazy korzystają z SQLite w pamięci. Lokalny panel odmawia dostępu bez tożsamości Access.

Nitro generuje konfigurację Workera w `.output/server/wrangler.json` na podstawie `wrangler.json`. Edytuj konfigurację źródłową. `cloudflare:check` buduje i pakuje Workera w trybie `--dry-run`. `cloudflare:deploy` publikuje aktualny build. Oba polecenia przyjmują `--env staging` dla testów i `--env ""` dla produkcji.

## Stan Cloudflare

Strefa `spojrzenie-i-gest.pl` jest aktywna na planie Free. Domena pozostaje u obecnego rejestratora. Produkcyjna strona WWW i rekordy MX domeny nadal wskazują Hostinger. Publiczny adres kontaktowy to `mstanczak06@gmail.com`. Baza produkcyjna `manufaktura` już istnieje w jurysdykcji EU i w odczycie z 27 grudnia 2026 nie zawierała tabel. Zespół Access to `aged-silence-b6f1`. Przez Cloudflare MCP potwierdzono też obecność sekretu Gmaila na Workerze testowym. Odczyt Wranglerem potwierdził zastosowanie migracji `0001_initial.sql`, `0002_booking_workflow.sql` i `0003_canonical_booking.sql` w bazie testowej.

## 1. Przygotuj testową bazę D1

1. Baza `manufaktura-test` z jurysdykcją EU ma UUID `90e5427f-e5bf-454e-824d-c00a282239de` i jest wpisana w `env.staging.d1_databases` w `wrangler.json`.
2. Uruchom poniższe polecenia po zweryfikowaniu konta i UUID testowej bazy. Polecenie migracji zakłada tabele w chmurze. [Jurysdykcja D1](https://developers.cloudflare.com/d1/configuration/data-location/), [migracje D1](https://developers.cloudflare.com/d1/reference/migrations/).

   ```sh
   npm run cloudflare:login
   npm exec -- wrangler whoami
   npm run cloudflare:migrate -- --env staging
   ```

3. Otwórz konsolę SQL bazy `manufaktura-test` i dodaj rolę dla adresu, którym właścicielka będzie się logowała do Access. W testach używaj fikcyjnych danych klientek.

   ```sql
   INSERT INTO user_roles (email, role) VALUES ('ADRES_WŁAŚCICIELKI', 'admin');
   ```

## 2. Skonfiguruj testowy Access

1. Jeśli **One-time PIN** nie jest dostępny, w **Zero Trust → Integrations → Identity providers** dodaj tę metodę logowania. [Konfiguracja One-time PIN](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/).
2. W **Zero Trust → Access controls → Applications → Create new application** wybierz **Self-hosted and private**. W **Add public hostname** ustaw subdomenę `test`, domenę `spojrzenie-i-gest.pl` i ścieżkę `/admin`.
3. Dodaj politykę **Allow** z regułą **Include → Emails** wyłącznie dla adresu właścicielki, któremu przyznasz rolę `admin` w D1. W metodach logowania aplikacji wybierz **One-time PIN** i ustaw czas sesji, np. 8 godzin.
4. W **Advanced settings → Cookie settings** włącz **HttpOnly**. Pozostaw **Cookie Path Attribute** wyłączony, aby żądania funkcji serwerowych poza ścieżką `/admin` otrzymywały podpisane cookie. Worker weryfikuje JWT i rolę na każdym wywołaniu administratora.
5. Zapisz aplikację. Otwórz ponownie jej edycję i w **Additional settings** skopiuj **Application Audience (AUD) Tag** do pola `env.staging.vars.ACCESS_AUD`. AUD i UUID bazy są identyfikatorami. Tokeny, klucze i dane logowania przechowuj poza repozytorium i frontendem. [Aplikacja Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/), [ustawienia cookie](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/), [weryfikacja JWT](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/).

## 3. Zweryfikuj i opublikuj Workera testowego

Testowy Worker ma osobną nazwę i bazę. `test.spojrzenie-i-gest.pl` jest skonfigurowany jako jego Custom Domain, który Wrangler dołączy przy publikacji. Adresy `workers.dev` i adresy podglądu są wyłączone. Przy aktualizacji istniejącego Workera najpierw zastosuj oczekującą migrację `0003_canonical_booking.sql` w bazie `manufaktura-test`. Zachowuje zgłoszenia, zgody i historię wysyłek zapisane przez obecny Worker. Dostosowuje schemat do formularza z `strona-martusi-poprawiona` i zachowuje limit 3 zgłoszeń na adres e-mail oraz 20 łącznie w każdym dziesięciominutowym oknie. [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

```sh
npm run cloudflare:check -- --env staging

# Po potwierdzeniu publikacji testowej:
npm run cloudflare:migrate -- --env staging
npm run cloudflare:deploy -- --env staging
```

Sprawdź na telefonie i komputerze:

- Strona główna, portfolio, polityka prywatności i formularz rezerwacji wyświetlają się poprawnie. Odnośnik kontaktowy otwiera wiadomość do `mstanczak06@gmail.com`.
- Otwarcie `/admin` bez sesji wymaga logowania. Właścicielka może wejść kodem e-mail. Inny adres otrzymuje odmowę. Po wylogowaniu panel ponownie wymaga logowania.
- Dodanie terminu w panelu pokazuje go w publicznym kalendarzu. Dwa zgłoszenia mogą oczekiwać, a po potwierdzeniu jednego drugiego nie można potwierdzić. Odrzucenie potwierdzonego zgłoszenia przywraca termin.
- Zgłoszenie ze studiem zapisuje się bez dzielnicy, dojazd jej wymaga, a zgoda na zdjęcia jest opcjonalna. Po skonfigurowaniu Gmaila sprawdź powiadomienie stylistki i wiadomość z decyzją. Użyj fikcyjnych danych i skrzynki odbiorczej, którą kontrolujesz.
- Sprawdź zamykanie zgłoszeń w panelu. Można zamknąć odrzucone zgłoszenie albo sprawę po terminie. W panelu można następnie ręcznie usunąć dane zamkniętego zgłoszenia.
- Błędne dane, brak potwierdzenia pełnoletności lub wypełnienie ukrytego pola antyspamowego blokują zapis. Po przekroczeniu limitu zgłoszeń formularz pokazuje komunikat i nie wysyła powiadomienia. Zakładka wiadomości w panelu udostępnia archiwum.
- W **Workers & Pages → Worker → Observability** sprawdź statusy HTTP, błędy i czas CPU względem limitów Workers Free. [Limity Workers](https://developers.cloudflare.com/workers/platform/limits/), [limity D1](https://developers.cloudflare.com/d1/platform/limits/).

## 4. Skonfiguruj Gmail i obsługę danych

1. Konto wysyłkowe SMTP wskazuje pole `BOOKING_MAIL_FROM`. Jeśli nie masz już hasła aplikacji dla tego konta, włącz weryfikację dwuetapową i utwórz je. Na nowym Workerze dodaj je jako sekret `GMAIL_APP_PASSWORD` w **Settings → Variables and Secrets** testowego Workera. Staging ma już ten sekret. Produkcyjny Worker wymaga osobnego ustawienia sekretu. Hasło wpisz bezpośrednio w Cloudflare. Worker korzysta z SMTP Gmaila z TLS. Wiadomości z odnośników na stronie oraz odpowiedzi klientek trafiają do `mstanczak06@gmail.com`. [Hasła aplikacji Google](https://support.google.com/accounts/answer/185833), [SMTP Gmaila](https://developers.google.com/workspace/gmail/imap/imap-smtp), [sekrety Workers](https://developers.cloudflare.com/workers/configuration/secrets/).
2. Po nowym zgłoszeniu Worker powiadamia stylistkę bez danych klientki w treści. Po potwierdzeniu lub odrzuceniu wizyty wysyła decyzję na adres ze zgłoszenia. Zapis decyzji w D1 jest niezależny od wyniku wysyłki. Przy definitywnym odrzuceniu przez SMTP można ponowić próbę z panelu. Przy nieznanym wyniku najpierw sprawdź folder **Wysłane** w Gmailu i odnotuj wynik w panelu. Brak sekretu oznacza zapis zgłoszeń i decyzji bez gotowej wysyłki.
3. Po zakończeniu wizyty lub obsługi odrzuconego zgłoszenia wybierz w panelu **Zamknij sprawę**, a następnie **Usuń dane zgłoszenia**. Po załatwieniu sprawy usuń też odpowiadającą jej korespondencję z Gmaila i ze starej skrzynki firmowej, jeśli nadal jest tam przechowywana. Dokumenty wymagane przepisami zachowaj oddzielnie przez wymagany okres. Kopie odzyskiwania D1 w planie Workers Free obejmują ostatnie 7 dni. [Kopie D1](https://developers.cloudflare.com/d1/reference/time-travel/).
4. Przed usunięciem zgłoszenia dotyczącego opublikowanych zdjęć zapisz oddzielnie identyfikator publikacji, datę i treść zgody oraz powiązanie pozwalające obsłużyć wycofanie zgody. Zachowuj ten zapis podczas publikacji.

## Cloudflare Turnstile w formularzu rezerwacji

Konfiguruj najpierw staging. Formularz na Workerze wymaga poprawnej weryfikacji Turnstile przed zapisem w D1. Praca lokalna przez `npm run dev` pozostaje możliwa z SQLite.

1. W Cloudflare otwórz **Turnstile → Add widget**. Wybierz **Managed**, region **Rest of World** i host `test.spojrzenie-i-gest.pl`. Pozostaw **Pre-clearance** wyłączone. [Tworzenie widgetu](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/).
2. W `wrangler.json` wpisz publiczny **Site Key** w `env.staging.vars.TURNSTILE_SITE_KEY`. **Secret Key** dodaj do testowego Workera jako sekret `TURNSTILE_SECRET_KEY`. Wklej go w ukrytym polu Terminala.

   ```sh
   npm exec -- wrangler secret put TURNSTILE_SECRET_KEY --env staging --config wrangler.json
   npm run cloudflare:check -- --env staging
   npm run cloudflare:deploy -- --env staging
   ```

3. Na stagingu dodaj przyszły termin, wybierz go na stronie i wykonaj fikcyjną rezerwację. Sprawdź zapis w panelu oraz oba e-maile. Widget w trybie Managed może rozpoznać użytkownika bez dodatkowego kliknięcia. Przy braku weryfikacji formularz blokuje wysyłkę. Jeśli formularz wyświetli błąd weryfikacji, ponów ją przez przycisk formularza. [Walidacja Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
4. Po udanym teście utwórz drugi widget dla `spojrzenie-i-gest.pl` i `www.spojrzenie-i-gest.pl`. Wpisz jego publiczny klucz w głównym `vars.TURNSTILE_SITE_KEY`, a sekret ustaw na produkcyjnym Workerze poleceniem `npm exec -- wrangler secret put TURNSTILE_SECRET_KEY --env "" --config wrangler.json`. Ustaw oba klucze w odpowiednim środowisku przed publikacją nowej wersji. Integracja korzysta z istniejących domen i bazy D1.

## 5. Skonfiguruj produkcję po akceptacji testów

1. Zapisz kopię lokalną strefy DNS oraz zachowaj działający hosting na czas przełączenia. Obecnie rekordy A i AAAA domeny głównej i CNAME dla `www` kierują WWW do Hostingera. Rekordy MX dotyczą poczty. Nie zmieniaj serwerów nazw ani konfiguracji poczty podczas przenoszenia WWW. [Eksport rekordów DNS](https://developers.cloudflare.com/dns/manage-dns-records/how-to/import-and-export/).
2. W **Zero Trust → Access controls → Applications → Create new application** wybierz **Self-hosted and private**. W jednej aplikacji dodaj dwa publiczne hosty `spojrzenie-i-gest.pl/admin` oraz `www.spojrzenie-i-gest.pl/admin`. Przypisz politykę **Allow** dla adresu Marty, wybierz **One-time PIN** i ustaw cookie jak na testach (**HttpOnly** włączone, **Cookie Path Attribute** wyłączony). Zapis aplikacji może od razu objąć logowaniem dotychczasowe ścieżki `/admin`, ponieważ ruch obu hostów już przechodzi przez Cloudflare. W **Edit → Additional settings** skopiuj produkcyjny tag AUD do głównego `vars.ACCESS_AUD` w `wrangler.json`. [Aplikacja Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/), [ustawienia cookie](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/).
3. Uruchom produkcyjną migrację dopiero po sprawdzeniu, że `DB` wskazuje `manufaktura` o UUID `ee50cbf2-accc-4edd-bc2d-a204425a3b62`. Następnie dodaj właściwą rolę `admin` w konsoli **tej** bazy.

   ```sh
   npm run cloudflare:migrate -- --env ""
   ```

4. Obie domeny są już wpisane jako `custom_domain: true` w głównym `routes`. Przeprowadź lokalny dry-run. Publikacja z tymi trasami wpływa na produkcyjne rekordy WWW. W potwierdzonym oknie przełączenia rozwiąż konflikt z dotychczasowym CNAME `www` zgodnie z komunikatem Cloudflare. Zapisz istniejący rekord przed jego usunięciem. Sprawdź też ewentualne konflikty A i AAAA domeny głównej. Zmiany powinny dotyczyć wyłącznie hostów WWW. [Custom Domains i konflikty DNS](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

   ```sh
   npm run cloudflare:check -- --env ""

   # Po potwierdzeniu publikacji i przełączenia WWW:
   npm run cloudflare:deploy -- --env ""
   ```

5. Sprawdź HTTPS, oba hosty, logowanie i odmowę dostępu, publiczną rezerwację, odnośnik kontaktowy i odczyt w produkcyjnym panelu. Zweryfikuj, że MX i odbiór poczty działają zgodnie z uzgodnionym planem. Jeśli trzeba przywrócić WWW, odłącz Custom Domains od Workera i odtwórz zapisane rekordy WWW Hostingera.

## 6. Wycofaj stare usługi po weryfikacji

Najpierw potwierdź działanie obu hostów, formularza rezerwacji, panelu i poczty. W Hostingerze sprawdź osobno hosting, odnowienie rejestracji domeny oraz usługę pocztową. Wyłączaj wyłącznie zatwierdzone usługi. Usuń projekt Supabase dopiero po oddzielnym potwierdzeniu, że poprzednie wdrożenia i integracje już go nie używają.
