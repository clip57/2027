# Raport D-134: Poranek, Sprawy i Przypomnienia (25.12.2026)

Polecenie użytkownika: „Zbuduj Poranek i Sprawy oraz Przypomnienia. Resztę pomiń”. Zgoda na zapis wagi, ciśnienia, snu i obwodów zmienia tę część decyzji D-111. Opublikowane na `main` 25.12.2026 na polecenie „Publikuj”.

## 1. Poranek
- **Okno wpisu:** waga, ciśnienie, zaśnięcie i pobudka (domyślnie z planu), raz w tygodniu talia i pas, co 4 tygodnie wszystkie obwody z przypomnieniem o zdjęciach. Zdjęć aplikacja nie zapisuje. Puste pole usuwa wartość, „Cofnij” przywraca.
- **„Dziś”:** rano (04:00–12:00) pasek, dopóki nie ma wpisu; karta ze średnią, tempem i nocami.
- **Pomiary `#/dzis?v=pomiary`:** średnia z 7 dni (od 3 pomiarów), tempo wobec zakresu z planu (od −0,3 do −0,5% tygodniowo), noce w oknie 23:00 ± 30 min, talia do wzrostu, tabela obwodów i lista wpisów.
- **Krótka noc (poniżej 6 h 30 min):** w dniu treningu podpowiedź z planu, bez zmiany planu treningu.

## 2. Sprawy i zegary planu
- **Własne sprawy:** treść, dzień, godzina, czas trwania, notatka. Okno pokazuje punkty planu o tej samej porze, ale niczego nie przesuwa.
- **Zegary:** terminy liczone od startu planu (kalibracja RIR, martwy ciąg rumuński, tempo masy, melatonina, witamina D3, BIA, obwody) oraz terminy egzaminów (opłata MPW, rejestracja i wybór miejsca CFA). BIA i obwody liczą następny termin od ostatniego wykonania.
- **Miejsca:** karta w „Dziś”, sprawy z godziną w planie dnia („Horyzont”), „Rok”, `#/dzis?v=sprawy`, wyszukiwarka (także „Dodaj sprawę: …”).

## 3. Przypomnienia
- **Kalendarz (.ics):** doszły praca dyplomowa, studia, egzaminy z terminami i sprawami oraz Poranek o 07:00 (domyślnie wyłączony). Plik jest migawką: po zmianach trzeba go pobrać ponownie.
- **Skrót na iPhonie:** instrukcja w „Dane” i adres `#/dzis?a=poranek` (także `#/dzis?a=sprawa`), tylko w wersji z serwera.

## 4. Zapis danych
Wyłącznie `setting`: `body.<pole>:RRRR-MM-DD`, `body.height`, `sprawa:<id>`, `zegar:<id>`. Typy zdarzeń, `reduce()`, baza i format synchronizacji bez zmian; w chmurze dane są szyfrowane jak pozostałe.

## 5. Kod
Obliczenia: `src/core/calc/body.js`, `src/core/calc/matters.js`. Widoki: `src/modules/poranek.js`, `src/modules/sprawy.js`. Kalendarz: `src/core/ics.js`. Style: `.mat-*` w `instrument.css`, sekcja D-134 w `horyzont-czas.css`.

## 6. Testy
Nowe: `tests/unit/body.test.mjs`, `tests/unit/matters.test.mjs`, `npm run e2e:poranek` (101 kontroli, oba style, 390 i 1280 px, z axe). Nowe widoki dopisane do `a11y.py`, `horyzont.py` i `horyzont_ekrany.py`. Wyłącznie wartości umowne.

Lokalnie: lint, typy i testy jednostkowe (394) bez błędów. Pełny zestaw przeglądarkowy (33 zestawy) i budżety bez błędów. Przebieg „Testy 2027” 51709593588 na gałęzi roboczej, z Safari i strażnikiem wizualnym: powodzenie.

## 7. Ograniczenia
- Aplikacja nie wysyła powiadomień sama: przypomina kalendarz albo Skrót. Powiadomienia push wymagają serwera i osobnej zgody.
- Wklejanie ze Zdrowia i działanie Skrótu na iPhonie nie były sprawdzone na telefonie.
- Safari i aplikacja z ekranu początkowego to dwie bazy: Skrót otwiera adres w przeglądarce, wpis trafia do drugiej przez synchronizację.
