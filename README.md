# Manufaktura spojrzenia i gestu

Strona prezentuje portfolio stylizacji paznokci i rzęs oraz informacje dla osób, które chcą zgłosić się jako modelki. Odwiedzający mogą obejrzeć przykłady prac, poznać zasady udziału i dowiedzieć się, jak umówić wizytę.

## Funkcje

- Portfolio obejmuje zdjęcia stylizacji i porównania efektów przed i po.
- Moduł rezerwacji online pozwala wybrać dostępny termin i wysłać zgłoszenie. Decyzja o przyjęciu lub odrzuceniu zgłoszenia trafia e-mailem.
- Panel administracyjny pozwala zarządzać terminami i zgłoszeniami. Na każdy termin można potwierdzić jedną rezerwację.

## Technologie

Aplikacja korzysta z TypeScript, React, TanStack Start i Nitro. Działa na Cloudflare Workers, korzysta z Cloudflare D1 do zapisu rezerwacji i z SQLite w środowisku lokalnym.
