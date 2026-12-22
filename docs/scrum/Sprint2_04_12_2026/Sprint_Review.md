# Sprint 2 - Sprint Review

**Projekt:** DormTech - Panel zgłoszeń usterek w akademiku  
**Zespół:** DMKSO  
**Okres Sprintu 2:** 04-21.12.2026  

## Cel Sprintu 2
Mieszkaniec zgłasza usterkę i śledzi jej status, a administrator obsługuje wszystkie zgłoszenia w jednej kolejce.

## Wykonane prace
- Mieszkaniec: rejestracja, dodawanie zgłoszenia z lokalizacją, lista własnych zgłoszeń, szczegóły z historią statusów, edycja i usuwanie w statusie "Nowe".
- Administrator: kolejka wszystkich zgłoszeń, zmiana statusu i priorytetu.
- Filtrowanie zgłoszeń po statusie i kategorii.
- Ochrona stron według roli i wylogowanie na stronach po zalogowaniu.
- 88 testów automatycznych uruchamianych w CI.
- Wydano wersję V0.2.

## Uwagi interesariusza (AI w roli administracji akademika)
Interesariusz ocenił, że aplikacja realizuje już główny cel: usterkę można zgłosić, obsłużyć i sprawdzić jej status.

Zaakceptowane:
- wszystkie priorytety wskazane po Sprincie 1
- usunięcie elementów technicznych ze strony startowej

Do poprawy:
- omyłkowo zamkniętego zgłoszenia nie da się ponownie otworzyć
- lokalizacja to jedna lista, przy większej liczbie pokoi wybór będzie niewygodny

Priorytety na kolejny sprint:
1. nadawanie ról użytkownikom przez administratora
2. wygodniejszy wybór lokalizacji (budynek, piętro, miejsce)
3. komentarze do zgłoszeń

## Decyzje PO
- Nadawanie ról (US-02) trafia do Sprintu 3 jako ostatnie Must.
- Pozostałe uwagi trafiają do Product Backlogu.
