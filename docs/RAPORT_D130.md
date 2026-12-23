# Raport D-130: „Horyzont”, etap 4 — Tydzień, Rok, widok na stojak, znaki modułów i ruch (23.12.2026)

Tylko w stylu „Horyzont”, bez zmian danych i zapisów. Wyniki testów całego przebiegu D-129–D-131: `RAPORT_D131.md` §4.

## 1. Co się zmieniło

| Część | Opis |
|---|---|
| Tydzień (`#/dzis?v=tydzien`) | siedem linii dnia jedna pod drugą, godziny zgadzają się w pionie, pod każdym dniem fakty z planu i wykonanie z dziennika; dotknięcie dnia otwiera jego plan |
| Rok | 58 tygodni planu z masztami egzaminów i obrony; skale w „Dziś” to teraz: Teraz, Dzień, Tydzień, Rok; miesiąc pokazuje Kalendarz (pierwsze pole w „Więcej”) |
| Widok na stojak (`#/stojak`) | telefon poziomo: niebo całego dnia, zegar, bieżące zajęcie i następne; tylko odczyt, ekran nie gaśnie, wyjście wraca do trybu skupienia, z którego się weszło |
| Znaki modułów | własne ikony na linii horyzontu, w tej samej siatce co pozostałe (`tools/icons.mjs`) |
| Ruch | jednorazowa kurtyna między modułami i zapłon odhaczonego kafla; bez ruchu przy ograniczeniu w systemie i przy ustawieniu „Ruch: Spokojny” |
| Obrazy startowe iOS | tło „Horyzontu” (`#050508`) |

## 2. Pliki

`dzis_hz_tydzien.js`, `dzis_hz_rok.js`, `stojak_hz.js`, `src/ui/curtain.js`, `src/ui/horyzont-czas.css`, `core/calc/week.js` (obliczenia roku), test `horyzont_czas.py`.

## 3. Ograniczenia

Widok na stojak sprawdzony w emulacji telefonu poziomo. Zachowanie blokady wygaszania na iPhonie — niesprawdzone.
