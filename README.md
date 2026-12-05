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

1. Utwórz własny pusty projekt Supabase. Wgraj migracje poleceniami `npx supabase link --project-ref ID_PROJEKTU` i `npx supabase db push`. [Instrukcja migracji Supabase](https://supabase.com/docs/guides/local-development/cli-workflows).
2. W hostowanym Supabase wyłącz publiczną rejestrację w ustawieniach Authentication i utwórz konto właścicielki według instrukcji powyżej.
3. Na hostingu Node ustaw zmienne z `.env.example` dla nowego projektu. Zmienne `VITE_*` ustaw na etapie budowania. Klucz `SUPABASE_SERVICE_ROLE_KEY` trzymaj wyłącznie w zmiennych serwera.
4. Zbuduj aplikację poleceniem `npm run build` i uruchom poleceniem `npm start`.

Do własnego logo dodaj plik do `public` i ustaw jego adres w `src/content/siteContent.ts`. Obecnie strona korzysta z lokalnej ikony.
