# Sprint 2 — 4b: API zmiany statusu i priorytetu

Endpoint: `PATCH /api/admin/tickets/[id]`. Wymaga sesji użytkownika z rolą `ADMIN`.

## Żądanie

`Content-Type: application/json`, obiekt z co najmniej jednym polem:

```json
{"status":"IN_PROGRESS","priority":"URGENT"}
```

Statusy Prisma: `NEW`, `IN_PROGRESS`, `RESOLVED`, `REJECTED`.
Priorytety Prisma: `LOW`, `MEDIUM`, `HIGH`, `URGENT`.

Uzgodnione na potrzeby tej implementacji przejścia (do potwierdzenia przez PO):

- `NEW` -> `IN_PROGRESS`;
- `IN_PROGRESS` -> `RESOLVED` albo `REJECTED`;
- `RESOLVED` i `REJECTED` to statusy końcowe;
- przesłanie aktualnego statusu bez zmiany jest idempotentne.

Zmiana wyłącznie priorytetu jest dozwolona, także bez zmiany statusu.

## Odpowiedzi

- `200` — `{ "ticket": { ... } }` — aktualny rekord zgłoszenia.
- `400` — nieprawidłowy JSON, pola lub wartości enum.
- `401` — brak sesji.
- `403` — brak roli ADMIN.
- `404` — zgłoszenie nie istnieje.
- `409` — nieprawidłowe przejście statusu lub konflikt równoległej aktualizacji.
- `500` — nieoczekiwany błąd serwera, bez ujawniania szczegółów.

Zmiana statusu i utworzenie `TicketStatusHistory` wykonywane są przez jedną transakcję Prisma.
Każdy wpis historii zapisuje `oldStatus`, `newStatus`, `ticketId`, `changedById`; czas zapisuje domyślne `changedAt` z Prisma.
Zapis samego priorytetu nie tworzy wpisu historii statusów.

## Testowanie

W `dormtech`: `npm.cmd run test`, `npm.cmd run lint`, `npm.cmd run build`.

Test ręczny: zaloguj się jako administrator i wykonaj PATCH z konsoli przeglądarki.
Po zmianie GET `/api/admin/tickets` powinien zwracać nowy status i priorytet, a w Prisma Studio powinna pojawić się odpowiednia pozycja w `TicketStatusHistory`.
Potwierdź `403` dla mieszkańca i `401` dla niezalogowanego.

Uwaga: testy Vitest mockują Prisma i Auth.js. Test z prawdziwym PostgreSQL należy wykonać osobno przed akceptacją PR.
