# Raport D-124: kierunek „Horyzont” i etap 0 — dwanaście poprawek spójności (22.12.2026)

Audyt graficzny i prototyp „Horyzont” są poza repozytorium (prywatne artefakty rozmowy). Tu: decyzje użytkownika i to, co zmieniło się w kodzie.
Etap 0 poprawia obecny wygląd; układ, działanie, dane i zapisy bez zmian.

## 1. Decyzje użytkownika po audycie (22.12.2026: „Akceptuję wszystko”)

1. **Kierunek „Horyzont”:** czas od lewej do prawej na każdym ekranie, jeden duży odczyt na ekran, światło oznacza „teraz”.
2. **Kolor tylko w danych;** przycisk główny biały na czarnym (w motywie jasnym odwrotnie).
3. **Mona Sans** w trzech szerokościach zamiast Inter (podzbiór na własnym serwerze, jak dotąd).
4. **Niebo nad linią czasu** liczone dla Warszawy.
5. **Płynne przejścia** między ekranami i skalami Teraz / Dzień / Tydzień / Rok (bez animacji nieskończonych).
6. **Nowy dolny pasek:** kapsuła „Dziś” oraz Dieta, Trening, Nauka, Więcej.
7. **„Dziś” bez powtórzeń** (dawki, blok i trening w jednym miejscu).
8. **„Stojak”** (telefon poziomo) i **własne ikony**.

Uwagi do prototypu: **intensywniejsze kolory** w wizualizacjach i **więcej szczegółów**, zwłaszcza strony do przeczytania w blokach CFA i MPW oraz
ćwiczenia z parametrami. Uwzględnione w drugiej wersji prototypu; wdrożenie w aplikacji — etapy 1–5 (§7).

## 2. Dwanaście poprawek etapu 0

| Nr | Było | Jest |
|---|---|---|
| 1 | Nazwy zakładek i przełączników przyklejone do górnej krawędzi | Na środku przycisku (`.seg-b`) |
| 2 | „Poprzedni / Następny” bez odstępu od treści (MPW, CFA, Meal Prep, Pielęgnacja) | Odstęp pod przyciskami; na telefonie jeden rząd, przy trzech przyciskach strzałki i „Dziś” |
| 3 | W trybie skupienia na komputerze „52,5” ucięte do „52,” | Pole na całą szerokość kolumny, kroki ± pod nim |
| 4 | Kropka dziesiętna w części liczb („0.5 g”) | Przecinek; teksty źródłowe zmieniane tylko przy wyświetlaniu |
| 5 | Różne zapisy procentów, postępu, dat i makroskładników | „28%”, „4 / 6”, „wtorek, 12 stycznia 2027”, „wt 12.01”, „11–17 stycznia 2027”, „B 31 · W 66,5 · T 27,4 g” |
| 6 | Systemowe pola wyboru (Meal Prep, tryb zakupów, filtry Nauki, Ustawienia, Dane, formularz Pielęgnacji) | `checkInput()` — okrągłe pola aplikacji w kolorze miejsca |
| 7 | MPW niebieski w module, fioletowy w Kalendarzu, ten sam co CFA w „Dziś” | Jeden kolor MPW (`--mpw`) wszędzie; CFA cyjan; studia fiolet |
| 8 | Emoji w nagłówkach, tabelach i plakietkach | Ikony Lucide z nazwą dla czytnika; dane i kopie tekstowe bez zmian |
| 9 | Wykresy w Statystykach treningu węższe od kart | Na szerokość karty, na komputerze po dwa obok siebie |
| 10 | Panel zapasu w Suplementacji przyklejony do tabeli | Odstęp 16 px |
| 11 | Strzałka „Nauka MPW” w „Dziś” spadała do nowego wiersza | Zawsze w wierszu tytułu |
| 12 | Znaczniki planu w module Nauki w czterech rzędach na telefonie | Jeden rząd, najważniejsze pierwsze, reszta po przesunięciu w bok (klawiaturą też) |

Przy okazji: „101 stron” zamiast „101 strona” (`plural`), „0 / 1 bloku” i „0 z 1 kroku” zamiast „bloków” i „kroków” (`gen`), „Zapas na 4 dni” zamiast „4 dnia” (`daysText`), a daty, „Faza 2”, „4 / 6” i makroskładniki nie rozrywają się między wierszami.

## 3. Kolory planów

| Token | Jasny | Ciemny | Gdzie |
|---|---|---|---|
| `--mpw` (nowy) | `oklch(0.47 0.2 266)` | `oklch(0.7 0.15 266)` | moduł MPW, karta i punkty planu w „Dziś”, Tydzień, Kalendarz, pigułka „na żywo” |
| `--cfa` | `oklch(0.5 0.095 228)` | `oklch(0.82 0.118 222)` | CFA wszędzie |
| `--blue` (nowy) | `oklch(0.471 0.15 264.8)` | `oklch(0.775 0.11 268)` | dawny błękit poza nauką: obiad, noty, oznaczenia źródeł, mata w rysunkach |
| `--regen` | bez zmian | bez zmian | studia w Kalendarzu (wcześniej kolor pielęgnacji) |

Wspólne reguły Nauki czytają `--cfa`; w widokach MPW (`data-plan="mpw"`, `.dz-mpw`) ta zmienna wskazuje `--mpw`. Sloty planu dnia z blokiem MPW mają
`domain: 'mpw'`. Kontrast par (4,5:1) i różnica między kolorami planów pilnowane w `tokens.test.mjs`.

## 4. Zapis liczb i dat — jedno miejsce

- `src/ui/text.js`: `macroText`, `ratio`, `kgReps`, `parts` (tekst dzielony tylko przy „ · ”), `gen` (rzeczownik po „z N” i „k / N”), `daysText`, `plain` (tekst źródłowy → przecinek i „35%”),
  `rich` (jak `plain`, a emoji jako ikony).
- `src/ui/dom.js`: `pct`, `plural`. `src/core/dates.js`: `headDate`, `listDate`, `spanDate`.
- Bez zmian: ułamki i numery części tematu („3/3”), jednostka „/d”, numery KNF, aktów prawnych i DOI, format plików i eksportów.

## 5. Pomiar (40 widoków, dane syntetyczne)

| Zapis | Przed | Po | Co zostało |
|---|---|---|---|
| Kropka dziesiętna w treści | 163 | 83 | numery KNF, rozdziałów i DOI |
| Emoji w treści / w podpowiedziach | 55 / 120 | 6 / 0 | strzałki „↔” w tabeli Rekompozycji |
| Procent z odstępem | 34 | 0 | — |
| Data techniczna w podpowiedzi | 126 | 0 | — |
| Postęp bez odstępów („4/6”) | 448 | 195 | części tematów, ułamki, akty prawne |

## 6. Testy

- Nowe: `tests/unit/text.test.mjs` (7), pary kontrastu i rozróżnialność kolorów planów w `tokens.test.mjs`, dziedzina slotów w `resolver.test.mjs`,
  `run_d124` w `tests/e2e/e2e.py` (32 widoki: zapisy, emoji, pola wyboru, środek przycisków; układ poprawek 2, 3, 7, 9–12) w obu wariantach.
- Dwie reguły lintera (`eslint.config.js`): pole wyboru tylko w `checkInput(…)`, bez emoji w treści budowanej przez `h()`.
- Zmienione: oczekiwane teksty w `e2e.py` („CFA 0 / 3 · MPW 0 / 3”, „Odtwórz”, „Start planu: nd 20.12 …”, nagłówek dnia); plakietki Zapasów —
  zakaz emoji także w podpowiedzi (wcześniej test wymagał ich w `title`).
- Przebieg 22.12.2026: lint, typy, budowa; jednostkowe 318 z 319 (1 pominięty — wymaga plików użytkownika); `plan_check`, `day_check`, `cfa_smoke` — 0 błędów;
  E2E 1816 / 1816; dostępność 0 naruszeń (390 i 1280 px, oba motywy); WebKit 249 / 249; Trening 0 błędów; synchronizacja 23 / 23; chmura 100 / 100;
  budżety 9 / 9; dokumenty PDF — wynik poprawny.

## 7. Co dalej

| Etap | Zakres |
|---|---|
| 1 | Fundament: tokeny i intensywna paleta, Mona Sans, przełącznik wyglądu w Ustawieniach (obecny / Horyzont) per urządzenie |
| 2 | „Dziś” i dolny pasek |
| 3 | Nauka, Trening, Zapasy, tryb skupienia |
| 4 | Tydzień, Rok, Stojak, ikony, przejścia |
| 5 | Pozostałe moduły |

W ostatnich czterech tygodniach przed egzaminem MPW (20.03.2027) — bez zmian układu.

**Obserwacja do decyzji (nie wdrożona):** szacunek daty ukończenia z tempa (`src/core/calc/tempo.js`) zakłada równe obciążenie dni. W planach D-123 dni
mają od 2 do 10 bloków, więc przy pracy dokładnie według planu szacunek odchyla się od −18 do +56 dni (MPW) i od −24 do +272 dni (CFA).
Propozycja: „Realizacja, 14 dni” — bloki wykonane do zaplanowanych w tym samym okresie.
