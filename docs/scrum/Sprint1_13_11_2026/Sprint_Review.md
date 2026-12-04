# Sprint 1 - Sprint Review

**Projekt:** DormTech - Panel zgłoszeń usterek w akademiku  
**Zespół:** DMKSO  
**Okres Sprintu 1:** 13-27.11.2026  

## Cel Sprintu 1
Przygotowanie dokumentu analizy wymagań, dokumentu architektury oraz działającego szkieletu aplikacji (walking skeleton).

## Wykonane prace
- Przygotowano dokument analizy wymagań z priorytetami MoSCoW.
- Przygotowano dokument architektury systemu.
- Uruchomiono bazę PostgreSQL w Docker Compose oraz model danych w Prisma z danymi testowymi.
- Dodano logowanie z rolami mieszkaniec i administrator.
- Dodano stronę startową DormTech i endpoint /api/health.
- Skonfigurowano testy (Vitest) i CI w GitHub Actions.
- Wersja ze Sprintu 1 została scalona do gałęzi main.

## Uwagi interesariusza (AI w roli administracji akademika)
Interesariusz ocenił, że przyrost przybliża MVP, ale na razie tylko technicznie - fundament jest gotowy, jednak aplikacja nie pozwala jeszcze zgłosić ani obsłużyć usterki.

Zaakceptowane:
- dokument analizy wymagań i dokument architektury
- logowanie z podziałem na mieszkańca i administratora

Do poprawy:
- wylogowanie powinno być dostępne na każdej stronie, ponieważ komputery w portierni są współdzielone
- strona startowa zawiera elementy techniczne (link do /api/health), których mieszkaniec nie powinien widzieć

Priorytety na kolejny sprint wskazane przez interesariusza:
1. zgłoszenie usterki przez mieszkańca z dokładną lokalizacją
2. lista własnych zgłoszeń ze statusem
3. kolejka wszystkich zgłoszeń dla administracji
4. zmiana statusu i priorytetu przez administrację

## Decyzje PO
- Uwagi interesariusza są zgodne z planem Sprintu 2 (tworzenie zgłoszeń, lista własnych zgłoszeń, kolejka administratora, zmiana statusu).
- Wylogowanie na każdej stronie zostaje dodane do zakresu Sprintu 2.
