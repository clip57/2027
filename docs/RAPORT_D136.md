# Raport D-136: plany CFA i MPW w wersji 9, plan pisania dwóch prac (27.12.2026)

Polecenie użytkownika: „Wgraj oba plany” — plany nauki w wersji 9 oraz plan pisania do 31 sierpnia.

## Co się zmieniło

- **CFA:** 374 bloki, 27.12.2026–12.05.2027, 109 dni, 330,37 h. Mocki bez zmian: 18.04, 01.05, 08.05.
- **MPW:** 393 bloki, 27.12.2026–19.03.2027, 83 dni (codziennie), 349,37 h. Symulacje bez zmian: 21.02, 27.02, 06.03, 13.03, 17.03. Koniec lektury 05.03.
- **Pisanie:** 364 bloki, 108 dni, 321 h 32 min. Praca magisterska 216 h 25 min (245 bloków), praca dyplomowa ze studiów podyplomowych 105 h 07 min (119 bloków).

| Okres | Praca | Bloki dnia | Termin |
|---|---|---|---|
| 04–29.01 | magisterska: rozdział próbny | 11:20, 12:20, w piątek też 13:30 | 15.02 |
| 17–31.05 (bez 29.05), 06.06 | dyplomowa | 08:00–16:23 z przerwą 11:20–12:13; 30.05 tylko 14:30 i 15:30 | 07.06 |
| 01–02.06 | dyplomowa | 15:30, 16:40 | |
| 03.06 | dyplomowa | 16:00, 17:00, 18:00 | |
| 05.06 | dyplomowa | 11:20–16:23, po egzaminie | |
| 07.06 | dyplomowa: ostatni blok | 15:30 | 07.06 |
| 20.06 | dyplomowa: przygotowanie obrony | 08:00–15:23 z przerwą 11:20–12:13 | obrona 21.06 |
| 08.06–15.08 | magisterska | dni robocze 15:30 i 16:40 (także 21.06, po obronie); soboty 08:00–15:23 bez 11:20; niedziele 09:10–15:23 bez 12:20 | 31.08 |

- Bez pisania: 30.01–16.05, 29.05 (zjazd X), 04.06 (nauka do egzaminów) i od 16.08. Dawne poranki pisania i dni robocze do 15.08 (D-123) usunięte.
- **Zmiany użytkownika z 27.12.2026** (przed publikacją) dotyczyły układu od maja. Pierwsza wersja miała 362 bloki, obecna 364: praca dyplomowa bez zmian, praca magisterska o 2 bloki więcej.
- Etapy: rozdział I do 03.07, III do 15.07, IV do 30.07, całość do 08.08, poprawki i wersja końcowa 09–15.08. Po 15.08 plan nie przewiduje bloków na uwagi promotora do całości.
- **Egzaminy 05.06** kończą się o 10:30 (użytkownik); początek o 08:00 to założenie. **Zjazd X** w niedzielę 30.05 skrócony do 14:23, bo od 14:30 jest pisanie.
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
