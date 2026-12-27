# Raport D-139: import planu pielęgnacji (27.12.2026)

## Problem
Import tylko dopisywał definicje: kroki usunięte z nowego pliku zostawały aktywne obok nowych. Ponowne wczytanie wcześniejszej wersji nic nie zmieniało, bo identyfikatory zdarzeń (z treści) były już znane.

## Zmiana
- Krok, którego nie ma w pliku: `until` = dzień przed importem (historia i odhaczenia zostają). Krok zaplanowany na później: `deleted`. Produkt: status `skonczony`. Dotyczy też pozycji dodanych ręcznie w aplikacji. Pusta lista w pliku niczego nie kończy.
- Definicja identyczna z bieżącą jest „już znana”. Powrót do treści wczytanej wcześniej dostaje identyfikator z treści i ostatniej zmiany, więc działa i jest taki sam na dwóch urządzeniach.
- Podgląd w „Dane” wymienia kroki i produkty, które się skończą, oraz liczbę nowych i zmienionych.

## Bez zmian
Typy zdarzeń, `reduce()`, format synchronizacji i format pliku `2027-care`.

## Kod i testy
`carePlanImport` (`src/core/calc/care.js`), `src/core/sync/bundle.js`, `src/modules/dane.js`; testy w `care.test.mjs` (w tym dwa urządzenia) i `e2e.py`.
