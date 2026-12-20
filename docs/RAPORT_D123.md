# Raport D-123: nowe plany CFA i MPW 2027 (19.12.2026)

Źródło: pliki użytkownika `MASTER_SCHEDULE_CFA_2027_FINAL.csv` i `MASTER_SCHEDULE_MPW_2027_FINAL.csv` (poza repozytorium).
Generowanie danych: `python3 tools/extract/plan_d123.py <MPW.csv> <CFA.csv>` → `src/data/cfa.json`, `mpw.json`, `week.json`, `day_template.json`.

## 1. Plany

| | CFA Level I 2027 | MPW (egzamin KNF) |
|---|---|---|
| Bloki | 396 w 125 dniach | 394 w 88 dniach |
| Okres | 19.12.2026–12.05.2027 | 20.12.2026–19.03.2027 |
| Godziny netto | 350,15 h | 349,9 h |
| Tryby | LEKTURA 204, PYTANIA 176, ARKUSZ 12, PRAKTYKA 4 | LEKTURA 299, PRAKTYKA 59, PYTANIA 6, ARKUSZ 15, OMÓWIENIE 15 |
| Próby egzaminu | arkusze LES 01.05 i 08.05 | 5 symulacji (3 × 60 min): 21.02, 27.02, 06.03, 13.03, 17.03 |
| Egzamin | 13.05.2027 | **20.03.2027, 11:00** |

Litera bloku w plikach 2027 oznacza slot godzinowy (B 08:00, C 09:10, D 10:10, E 11:20, G 12:20, J 13:30, L 14:30, N 15:30, Q 16:40,
X 21:00, Y 22:00; w czwartki P/S/V 16:00/17:00/18:00; arkusze po 60 min). Godziny są brane wprost z plików — przesunięcia
`week.studyMoves` (D-120, D-121) i `mpwShift` usunięte.

## 2. Rozstrzygnięcia użytkownika

1. **Styczeń bez pracy** — „Praca” 08:00–15:23 od 01.02.2027 (`work.from`).
2. **Praca dyplomowa** — usunięta z dni kolidujących z nowym planem; zostają 12–13.12, 13–14.02, 27–28.02 (20.12 usunięty decyzją 20.12.2026). Nowe terminy — §4.
3. **19.03 wolne od pracy** (`work.leave`, także 10–12.05 przed egzaminem CFA).
4. **19.03** — bez treningu, dieta NT, wariant „dzień przed egzaminem” (`d123_1903`).
5. **Egzamin MPW 20.03.2027 o 11:00.**
6. **20.02** (zjazd) — bez treningu; kreatyna o 19:52 z białkiem.
7. **Stare odhaczenia nie liczą się.** Dziennik zdarzeń jest niezmienny (synchronizacja między urządzeniami i chmura — usunięcie zdarzeń
   rozjechałoby urządzenia), dlatego stare zdarzenia zostają w bazie, ale nie wpływają na postęp: `mpw.done` ma teraz pole `plan`
   jak `cfa.done` (`MPW_PLAN_VERSION` = 2, `CFA_PLAN_VERSION` = 17), a `reduce()` liczy wyłącznie zdarzenia bieżącej wersji planu.
   Postęp obu planów startuje od zera.
8. **Bloki 23.11–18.12** — nie istnieją w nowych planach (CFA zaczyna się 19.12, MPW 20.12).
9. **Szczegóły bloku**: zadania, wskazówka, kryterium ukończenia, pytanie kontrolne, odsyłacze do materiałów (Schweser / Curriculum /
   literatura — strona PDF w podpowiedzi; arkusze KNF — odnośnik). Pola techniczne planu (strony, kody, zależności) pominięte w pakiecie.

## 3. Zmiany techniczne

- `resolver.js`: reguły D-101/D-103 (bloki K/L/M wokół treningu) rozpoznają bloki **po godzinie** (`cfaAt(date, '19:40')`, blok kończący się
  19:33), skracanie okna treningu — bloki spoza godzin szablonu, relaks przed 22:00 — dowolny blok o 22:00. `sourceText()` — „SchweserNotes
  Book N · …”, bez „.pdf”, adres arkusza KNF tylko w podpowiedzi; w „Dziś” (plan dnia i karta „Nauka MPW”) ta sama linia źródła co w module.
- `plan-split.js`: część osobna z polami zadań (`TASK_FIELDS`) i dwoma słownikami — `files` (adresy odsyłaczy jako „@n”) i `texts`
  (wspólne teksty wskazówek i kryteriów jako numery); `unpackPart` odtwarza wartości. Pliki części osobnej: CFA 137 KB, MPW 177 KB (bez słowników ok. 300 / 380 KB); `2027.html` 1856 KB — budżet 1900 KB bez zmian.
  Strażnik w `tools/build.mjs` sprawdza każde pole tekstowe pierwszego bloku.
- `validate.js` / `store.js`: `mpw.done.plan` (liczba całkowita), filtr wersji w reduktorze (`reduce-incremental.test.mjs` — obie ścieżki).
  Wszystkie zapisy odhaczeń (moduł, tryb skupienia, „Oznacz cały dzień”, karta „Nauka MPW” w „Dziś”) niosą wersję planu — pilnuje tego test
  w `plan-mpw.test.mjs` (wyłapał brak wersji w karcie „Dziś”).
- Moduły: tryby i kategorie nowych planów (MPW — lektura / symulacja / omówienie; CFA — „Arkusz LES”, „Etapy planu”), zakładki: CFA od 21.03.2027,
  MPW do 20.03.2027. CFA: powiązania z obszarami KNF wyświetlane bez zdublowanego prefiksu.
- „Zadania bloku” (`taskDetails` w `study_focus.js`): treść budowana przy pierwszym rozwinięciu — pełny harmonogram MPW 6,7 tys. węzłów DOM
  zamiast 15,5 tys. (budżet 8500 bez zmian).
- `tools/export_plans_csv.mjs`: kolumny MPW z pliku planu.

## 4. Praca dyplomowa (decyzje użytkownika 19–20.12.2026)

- **Przed egzaminem CFA:** 10.04, 11.04, 17.04, 18.04.2027 08:00–11:03 (02.05 — bez pracy dyplomowej) i **21.03** — dzień po egzaminie MPW
  (decyzja 20.12.2026; od 14:30 bloki CFA L, N, Q, X, Y — w dniu 8 bloków nauki i pisania); 27–28.03 niedodane.
- **Po egzaminie CFA:** każdy weekend bez studiów do 15.08, 08:00–15:23 (sloty A–G, jak zjazd): 15–16.05, 22–23.05, **06.06**, 12–13.06, 19–20.06,
  26–27.06, 03–04.07, 10–11.07, 17–18.07, 24–25.07, 31.07–01.08, 07–08.08, 14–15.08 (decyzje 20.12.2026: weekendy lipca, 06.06 i okres 16.07–15.08).
  Weekend 29–30.05 — zjazd X (studia).
- **05.06 — egzamin końcowy studiów (online):** rano 08:00–11:03 3 bloki pracy dyplomowej (`week.thesis.dateTimes`), egzamin w planie
  11:20–15:23 (pole `from` bloku weekendu; godzina egzaminu nieznana — do poprawy, gdy będzie znana).
- **21.06 — obrona pracy dyplomowej** (studia podyplomowe, online): blok weekendu rodzaju `egzamin` 08:00–15:23 w miejsce „Praca”
  (godzina obrony nieznana), bez pisania pracy. **22.06** — zwykły dzień roboczy z 3 blokami pracy dyplomowej (dawne „obrony 21 lub 22.06
  wg przydziału” — przydział: 21.06).
- **20.12.2026** — poranek bez pracy dyplomowej (decyzja 20.12.2026; sloty 08:00–11:03 to „Czas własny”).
- **Dni robocze po egzaminie CFA:** 14.05–13.08.2027, 64 dni (bez dnia egzaminu 13.05, Bożego Ciała 27.05 i obrony 21.06),
  3 bloki dziennie w godzinach bloków nauki dni roboczych od 01.02, bez bloku 22:00: pn–śr i pt 15:30–16:23, 16:40–17:33, 21:00–21:53
  (kolacja 20:50 jak w dni z blokiem 21:00); czwartek 16:00–16:53, 17:00–17:53, 18:00–18:53 (wariant `czwartek_st`: zakupy 15:30, sauna 19:05).
  Dane: `week.thesis` (`days`, `times` wg dnia tygodnia, `dateTimes` wg daty — 05.06); resolver — `thesisBlocks(date)`, sloty `thesis: true`,
  `block: 'praca'`, blok 21:00 w slocie `slot.thesis.2100`; bez odhaczeń. Rano praca (08:00–15:23).
- **Kontrola kolizji (20.12.2026):** żaden blok pracy dyplomowej nie nachodzi na blok CFA / MPW, studia, egzamin ani inny slot dnia
  (test `plan-cfa.test.mjs` — każdy dzień od 20.12.2026; `day_check.mjs` — każdy slot `praca` względem bloków CFA / MPW); w żadnym dniu
  nauka i pisanie razem nie przekraczają 9 bloków (9 — 13–14.02, 27–28.02, 10–11.04, 17–18.04). Bloki CFA i MPW bez zmian. Trening: sesje bez zmian;
  w czwartki 22.07, 29.07, 05.08 i 12.08 (nowe dni pracy dyplomowej) układ `czwartek_st` jak w pozostałe czwartki z blokami — sauna 19:05–20:15
  zamiast 17:55–19:05, zakupy 15:30 zamiast 19:05.
- **CSV planu:** `node tools/export_thesis_csv.mjs <katalog poza repozytorium> [od RRRR-MM-DD]` — `PRACA_DYPLOMOWA_BLOKI.csv` (wiersz = blok,
  suma narastająco; od 20.12.2026: 397 bloków) i `PRACA_DYPLOMOWA_DNI.csv` (wiersz = dzień, z blokami CFA / MPW tego dnia; 99 dni).

**Czas na pracę dyplomową od 20.12.2026** (99 dni):

| Okres | Dni | Netto (sloty 53 min) |
|---|---|---|
| 08:00–11:03: 13–14.02, 27–28.02, 21.03, 10–11.04, 17–18.04, 05.06 | 10 | 10 × 2 h 39 min = 26 h 30 min |
| 08:00–15:23: 15–16.05, 22–23.05, 06.06, 12–13.06, 19–20.06, 26–27.06, 03–04.07, 10–11.07, 17–18.07, 24–25.07, 31.07–01.08, 07–08.08, 14–15.08 | 25 | 25 × 6 h 11 min = 154 h 35 min |
| Dni robocze 14.05–13.08 (3 bloki; bez 27.05 i 21.06) | 64 | 64 × 2 h 39 min = 169 h 36 min |
| **Razem** | **99** | **350 h 41 min** |

Okno z przerwami obejmuje śniadanie, przerwy kognitywne i lunch (po egzaminie). W dni robocze bloki nie leżą w jednym oknie (trening między blokami).

## 5. Otwarte

- 20.03 (egzamin MPW) — trening bez zmian (decyzja użytkownika).
- Dzień obrony (otwarty od D-116) — rozstrzygnięty: 21.06.2027 (decyzja 20.12.2026); godziny egzaminu końcowego 05.06 i obrony — nieznane (w planie 11:20–15:23 i 08:00–15:23).
- **Wolne poranki 21.12.2026–14.05.2027 bez pracy dyplomowej (stan 20.12.2026):** 08:00–11:03 wolne (bez nauki, pracy i studiów) —
  21, 22, 23.12 i 31.12, 01.01 (wolne do 12:13), 27–29.03 (Wielkanoc), 01.05, 03.05 (21.03 — dodany do pracy dyplomowej decyzją 20.12.2026)
  (02.05 — wykluczony decyzją 19.12.2026). Poza porankami: dni robocze stycznia (04–29.01 bez 06.01) — wolne 11:20–15:23.

## 6. Testy

Testy jednostkowe (plan-cfa, plan-mpw, d120, d121, resolver, plan-split, reduce-incremental, cfa-pace, attention, ics, search, sync)
i E2E przepisane na fakty nowych planów (zegary testów CFA/MPW w grudniu 2026; `TEST_NOW` 30.11 zostaje dla diety, treningu i suplementów).
Wyniki pełnego przebiegu — w opisie commitu i w odpowiedzi dla użytkownika.
