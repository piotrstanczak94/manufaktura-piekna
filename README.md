# Manufaktura spojrzenia i gestu

Strona działa na TanStack Start i Node.js. Terminy, formularze i panel stylistki korzystają z Supabase. Schemat bazy znajduje się w `supabase/migrations`.

## Uruchomienie lokalne z pustą bazą

Wymagany jest Node.js 22. Lokalny Supabase uruchamia się przez CLI i środowisko zgodne z Dockerem. [Instrukcja Supabase CLI](https://supabase.com/docs/guides/local-development).

1. Uruchom Docker Desktop lub OrbStack.
2. W katalogu projektu wykonaj:

   ```sh
   npm ci
   npx supabase start
   cp -n .env.example .env.local
   ```

3. Przepisz wartości z `npx supabase status` do lokalnego pliku `.env.local`:

   | Wartość z Supabase | Zmienna |
   | --- | --- |
   | Project URL / API URL | `VITE_SUPABASE_URL` i `SUPABASE_URL` |
   | Publishable key lub anon key | `VITE_SUPABASE_PUBLISHABLE_KEY` |
   | Secret key lub service_role key | `SUPABASE_SERVICE_ROLE_KEY` |

4. Wykonaj `npm run dev` i otwórz [stronę lokalną](http://127.0.0.1:8080/).

Na Macu z Apple Silicon możesz użyć natywnego trybu bez Dockera. W kroku 2 uruchom `SUPABASE_EXPERIMENTAL_STACK=1 npx supabase@3.5.0 start --runtime native`. Przy odczycie statusu użyj tego samego ustawienia, czyli `SUPABASE_EXPERIMENTAL_STACK=1 npx supabase@3.5.0 status`. Adresy API i Studio odczytaj ze statusu, bo porty w tym trybie są przydzielane automatycznie.

## Konto administratora

W lokalnym Supabase Studio (adres z `supabase status`) otwórz **Authentication → Users**, utwórz użytkownika z e-mailem i hasłem i skopiuj jego UID. W **SQL Editor** nadaj mu rolę, podstawiając właściwy UID:

```sql
insert into public.user_roles (user_id, role)
values ('TU_WKLEJ_USER_UID', 'admin')
on conflict (user_id, role) do nothing;
```

Zaloguj się pod [`/admin`](http://127.0.0.1:8080/admin). W zakładce **Terminy** możesz dodać termin testowy.

## Wdrożenie

1. Przed uruchomieniem nowej wersji aplikacji zastosuj migracje Supabase do i włącznie z `20261206121000_booking_launch_guards.sql`. W ustawieniach Authentication wyłącz publiczną rejestrację i nadaj kontu stylistki rolę `admin`. [Instrukcja migracji Supabase](https://supabase.com/docs/guides/local-development/cli-workflows).
2. W Hostingerze wybierz Web App z Node.js 22 (co najmniej 22.12). Komenda budowania to `npm run build`, katalog wynikowy to `.output`, a plik startowy to `.output/server/index.mjs` liczony od katalogu projektu. Przy uruchomieniu poleceniem użyj `npm start`.
3. Ustaw `VITE_SUPABASE_URL` i `VITE_SUPABASE_PUBLISHABLE_KEY` na etapie budowania. Dla serwera ustaw `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` i `SMTP_PASSWORD` (hasło firmowej skrzynki Hostinger).
4. Przy przesyłaniu ZIP pomiń pliki `.env*` z danymi uwierzytelniającymi, `portfolio-originals/` i `node_modules/`. Wersje WebP używane na stronie znajdują się w `public/images/`.
5. Po uruchomieniu sprawdź HTTPS, logowanie do panelu i obie strony obiegu poczty: powiadomienie stylistki po zgłoszeniu oraz wiadomość do osoby zgłaszającej się po decyzji.

Gdy panel pokazuje nieznany wynik wysyłki do klientki, sprawdź dziennik dostarczania w hPanelu (E-maile → Dzienniki poczty e-mail). Oznacz wynik w panelu dopiero po ustaleniu, czy SMTP przyjęło wiadomość. Sam brak wiadomości w skrzynce odbiorczej nie potwierdza odrzucenia przez SMTP.

Limit zgłoszeń to trzy na ten sam adres i 20 łącznie w każdym dziesięciominutowym oknie. Liczniki są współdzielone przez instancje aplikacji. Jeśli limit jest osiągnięty, rezerwacja pozostaje dostępna po rozpoczęciu następnego okna.

## Usuwanie danych po zamknięciu sprawy

Po zakończeniu wizyty lub obsługi odrzuconego zgłoszenia wybierz w panelu **Zamknij sprawę**, a następnie **Usuń dane zgłoszenia**. Po załatwieniu sprawy usuń też odpowiadającą jej korespondencję z firmowej skrzynki. Dokumenty wymagane przepisami zachowaj oddzielnie przez wymagany okres.

Przed usunięciem zgłoszenia dotyczącego opublikowanych zdjęć zapisz oddzielnie minimalny dowód zgody: identyfikator publikacji, datę i treść zgody oraz powiązanie pozwalające obsłużyć wycofanie zgody. Zachowuj go podczas publikacji. Po wycofaniu zgody usuń zdjęcia z własnych kanałów i usuń zapis, gdy przestanie być potrzebny do obsługi sprawy.
