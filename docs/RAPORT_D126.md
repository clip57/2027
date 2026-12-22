# Raport D-126: etap 2 „Horyzontu” — „Dziś” i dolny pasek (22.12.2026)

Nowy układ działa **tylko w stylu „Horyzont”** (Ustawienia → Wygląd → Styl). Obecny wygląd jest bez zmian: 120 zrzutów (30 widoków i stanów × 390
i 1280 px × 2 motywy) porównanych ze stanem sprzed etapu — 0 różnic. Dane, zdarzenia, synchronizacja i treść planów bez zmian.

## 1. „Dziś”

| Część | Co pokazuje | Skąd liczby |
|---|---|---|
| Linia dnia | niebo nad Warszawą dla daty i godziny; punkty planu jako wieże (szerokość = czas trwania, okna = strony, pytania lub serie, świecą wykonane); dawki jako światła pod horyzontem | plan dnia, dziennik zdarzeń, położenie słońca |
| Panel „Teraz” — nauka | źródło, **strony największą cyfrą**, miejsce w książce, zbiór aktów, przepisy, zadania, wskazówka, kryterium, powroty | pola bloku z planu CFA lub MPW |
| Panel „Teraz” — trening | ćwiczenie, seria, ciężar i powtórzenia do ustawienia, RIR, przerwa, zakres ruchu, uwaga, cała lista ćwiczeń | plan treningu, własne zapisy |
| Panel „Teraz” — pozostałe | posiłek (skład i gramy), Meal Prep (bieżący krok), pielęgnacja, studia, pisanie pracy, praca, egzamin, sen | plan dnia i moduły |
| Dalej | reszta dnia z parametrami i rozwijanymi szczegółami; po ostatnim punkcie — „Jutro od rana” | plan dnia |
| Wymaga uwagi | zaległe bloki **od razu do odhaczenia**, braki przed zakupami, suplementy, niewysłane zmiany | te same sygnały co dotąd |
| Dziś w liczbach | łuki: bloki MPW i CFA, serie, dawki, Meal Prep, pielęgnacja; kalorie i makroskładniki; od 20:00 — podsumowanie dnia | dziennik zdarzeń |
| Zapasy, Plany nauki, Aktywność treningowa, Jutro | jak karty obecnego wyglądu, każda raz | dziennik i plan |

**Cztery skale czasu** w jednym przełączniku: Teraz, Dzień (cały plan dowolnego dnia), Tydzień i Miesiąc (istniejące widoki; „Rok” — etap 4).

**Podgląd innej godziny:** dotknięcie wieży, przeciągnięcie po linii albo strzałki na klawiaturze; „Wróć do teraz” lub powrót sam po chwili.
Podgląd nic nie zapisuje.

**Bez powtórzeń (D-041, D-064):** nazwy dawek tylko w planie dnia, blok i trening w jednym miejscu, w liczbach same liczby.

**Odhaczanie:** kafel z literą bloku albo ikoną jest przyciskiem (44 px), działa też gest przesunięcia wiersza. Zapisy to te same zdarzenia co
w modułach (`cfa.done`, `mpw.done`, `train.set`, `prep.step`, `care.done`, `setting`). Bloki nauki można odhaczyć z wyprzedzeniem, dawek i treningu — nie.
Ciężar i powtórzenia: własny wpis, potem poprzednia seria, potem ostatni trening; bez żadnego z nich — kreska. Zapis dopiero po „Seria wykonana”.

**Ekran komputera:** od 1400 px panel w trzech kolumnach i strona w dwóch; 1000–1399 px — dwie kolumny liczb.

## 2. Dolny pasek (telefon)

Kapsuła „Dziś” oraz Dieta, Trening, Nauka, Więcej. Kapsuła ma barwę nieba o tej godzinie i pierścień z upływem bieżącego punktu planu. W „Dziś” podpis to data,
w innych modułach — co trwa i do której; zastępuje tam pigułkę z punktem planu (stoper przerwy i trwający trening zostają w pigułce). „Nauka” otwiera plan bieżący,
a MPW i CFA przełącza się u góry widoku. **Własny wybór pozycji paska działa jak dotąd.**

## 3. Co zostało zachowane

Ukrywanie kart, wybór pozycji paska, paleta ⌘K, gesty i ich odpowiedniki, skróty klawiatury, stoper, tryby skupienia, notatka „przed startem”, dni poza planem,
wydruk. Porównanie odsyłaczy obu wersji „Dziś” w trzech dniach planu: jedyny brak to „Plan CFA” i „Bloki CFA” po zakończeniu planu (od 13.05.2027) —
moduł jest wtedy w menu.

## 4. Poprawki znalezione przy okazji

1. **Komunikat z przyciskiem „Cofnij” nie przyjmował dotknięć**, a zielony komunikat miał przezroczyste tło — błąd także w wersji opublikowanej; poprawiony w obu wyglądach
   (jedyna zmiana widoczna poza „Horyzontem”), z testem w `npm run e2e`.
2. Strzałka na końcu linii dnia nie zmienia już daty.

## 5. Budowa

| Plik | Rola |
|---|---|
| `src/core/calc/day-points.js`, `block-read.js` | punkty dnia z rodzajem (`kindOf`, `dayPoints`, `pointNow`), odczyt bloku nauki (źródło, strony, zadania) — czysta logika |
| `src/modules/dzis_data.js` | dane „Dziś” wspólne dla obu wyglądów |
| `src/modules/dzis_hz.js` | widok (skale, listy, liczby, dni poza planem) |
| `src/modules/dzis_hz_kit.js`, `_panel.js`, `_read.js`, `_rows.js` | stan i zapisy, panel „Teraz”, strony, wiersze planu |
| `src/ui/skyline.js`, `gauges.js`, `hz.js`, `capsule.js` | linia dnia, przyrządy, drobne części, kapsuła |
| `src/ui/horyzont-dzis.css` | układ (warstwa `horyzont`, każda reguła pod `data-look="horyzont"`) |

`renderDzis` wybiera wersję przez `isHoryzont()`. Pola planów używane tylko tu (strony zbioru, powroty, podstawa) — `taskExtras()` w `plan-split.js`.

## 6. Kontrole

| Zestaw | Wynik |
|---|---|
| Lint, typy, budowa; `npm test` | 349 / 350 (1 pominięty — wymaga plików użytkownika) |
| `npm run e2e` (obecny wygląd) | 1818 / 1818 |
| `npm run e2e:horyzont` — `horyzont.py` / `horyzont_dzis.py` | 37 / 37 i 105 / 105 |
| To samo w silniku Safari | 24 / 24 i 70 / 70 |
| Kontrast „Dziś” z pikseli | ok. 23 tys. wierszy tekstu (390 i 1280 px, oba motywy, wiele pór dnia), 0 poniżej progu WCAG AA |
| `npm run a11y` (oba wyglądy, 390 i 1280 px, oba motywy) | 0 naruszeń |
| `npm run e2e:webkit` / `e2e:trening` / `cfa_smoke` / `plan_check` / `day_check` | 249 / 249, pozostałe 0 błędów (3 znane ostrzeżenia planu) |
| `npm run e2e:sync` / `e2e:cloud` / `budget` / `pdf:smoke` | 23 / 23, 100 / 100, 9 / 9, poprawny |
| Strażnik wizualny (obecny wygląd, baza `73601c3`) | 120 zrzutów, 0 różnic |

Budżety podniesione świadomie na czas dwóch wyglądów: arkusz 270 → 330 KB (jest 302), jeden plik 2060 → 2260 KB (jest 2199). Start aplikacji bez zmian limitu.

## 7. Ograniczenia

- Niesprawdzone na prawdziwym iPhonie — tylko w silniku Safari na komputerze.
- W module Nauka, Treningu, Zapasach i trybie skupienia układ jest jeszcze stary (etap 3).
- „Miesiąc” zamiast „Roku” do etapu 4.

## 8. Co dalej

Etap 3 — Nauka, Trening, Zapasy i tryb skupienia, tylko w „Horyzoncie”; w Nauce także „Realizacja, 14 dni” zamiast szacunku tempa, który przy nierównych
planach D-123 bywa mylący. Od 20.02 do 20.03.2027 bez zmian układu.
