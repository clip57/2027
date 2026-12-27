# Raport D-136: plany CFA i MPW w wersji 9, plan pisania dwóch prac (27.12.2026)

Polecenie użytkownika: „Wgraj oba plany” — plany nauki w wersji 9 oraz plan pisania do 31 sierpnia.

## Co się zmieniło

- **CFA:** 374 bloki, 27.12.2026–12.05.2027, 109 dni, 330,37 h. Mocki bez zmian: 18.04, 01.05, 08.05.
- **MPW:** 393 bloki, 27.12.2026–19.03.2027, 83 dni (codziennie), 349,37 h. Symulacje bez zmian: 21.02, 27.02, 06.03, 13.03, 17.03. Koniec lektury 05.03.
- **Pisanie:** 362 bloki, 103 dni, 319 h 46 min. Praca magisterska 214 h 39 min, praca dyplomowa (studia podyplomowe) 105 h 07 min.

| Okres | Praca | Termin |
|---|---|---|
| 04–29.01 (42 bloki) | magisterska: rozdział próbny | 15.02 |
| 17.05–06.06 | dyplomowa | 07.06 |
| 19.06 | dyplomowa: przygotowanie obrony | obrona 21.06 |
| 08.06–29.08 | magisterska | 31.08 |

- Od 30.01 do 16.05 bez pisania. Dawne poranki pisania i dni robocze do 15.08 (D-123) usunięte.
- **Praca zarobkowa:** dni wolne 13.05 i 17–31.05 dopisane do `work.leave`.
- **Zjazd III przeniesiony** z 09–10.01 na 23–24.01 (w sobotę od 10:10, w niedzielę od 12:20). Podstawa: arkusz planu v9, który ma w dniach 09–10.01 po 9 bloków nauki. Koniec o 17:33 to założenie — **do potwierdzenia przez użytkownika**.
- **Terminy złożenia** w Sprawach (14 dni wcześniej), Roku i kalendarzu .ics.
- Zakładka „Praca dyplomowa” i panel „Teraz” pokazują nazwę pracy, etap i termin.

## Skutki dla danych

- `CFA_PLAN_VERSION` = 19, `MPW_PLAN_VERSION` = 4: numery bloków oznaczają inne dni, więc odhaczenia ze starszych planów nie liczą się. Zapisy zostają w bazie.
- Bez zmian typów zdarzeń, `reduce()`, bazy i formatu synchronizacji.

## Technicznie

- Skrypt: `python3 tools/extract/plan_d136.py <MPW.csv> <CFA.csv>` (używa `plan_d132.py`, przerywa przy kolizji nauki, pisania, studiów i pracy).
- `week.thesis`: `parts`, `deadlines`, `stages`, `times` (wg dnia tygodnia), `dateTimes`, `days`. Odczyt tylko przez `thesisBlocks(date)` i `thesisInfo()` z `resolver.js`.
- Repozytorium jest publiczne: w planie są ogólne nazwy zadań, bez tematów prac.
- Eksport: `node tools/export_thesis_csv.mjs <katalog> [od]` — z nazwą pracy i etapem.
- Po wgraniu planów zaktualizuj też liczby w `tools/verify/verify_all.py` i sprawdź `python3 tools/verify/verify_all.py --data-only` (krok CI).
