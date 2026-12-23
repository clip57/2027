# Raport D-128: etap 3 „Horyzontu” — Nauka i tryb skupienia nauki (23.12.2026)

Etap 3 wznowiony na polecenie użytkownika („Przejmij i zacznij”). Ta część obejmuje **MPW, CFA, nowy widok pracy dyplomowej i tryb skupienia nauki**. Działa tylko w stylu
„Horyzont”. Trening, Zapasy oraz skupienie treningu i gotowania — następne części etapu. Dane, zdarzenia, synchronizacja i treść planów bez zmian.

## 1. Co się zmieniło

| Część | Opis |
|---|---|
| Nagłówek | dni do egzaminu największą cyfrą na horyzoncie, obok **panorama całego planu**: kolumna to dzień, komórka to blok (wykonany, zaplanowany, zaległy), znacznik arkusza, ostatnia kolumna to egzamin. Suwak z myszy, dotyku i klawiatury, kliknięcie otwiera dzień |
| Fakty | Bloki, Godziny, Zaległe i „Realizacja, 14 dni” (§3) |
| Dzień | wiersze bloków ze stronami i zadaniami, rozwijane szczegóły, „Oznacz cały dzień”; na komputerze obok pełny panel wybranego bloku |
| Zaległe | nowa zakładka z liczbą: bloki według dat, od razu do odhaczenia, i „Plan nadrabiania” |
| Harmonogram | od bieżącego tygodnia, minione i kolejne tygodnie na żądanie, filtry w miejscu |
| Kalendarz | miesiące z niebem każdego dnia i kreskami bloków, wybrany dzień pod siatką albo obok niej |
| Błędy | dziennik z formularzem, podziałem według rodzaju, szukaniem, edycją i eksportem |
| Plan | krzywa postępu na tle planu, tempo, etapy na osi czasu, arkusze, źródła lektury, obszary, kategorie, tryby |
| Praca dyplomowa | **nowy widok do odczytu** (`#/mpw?v=praca`): 99 dni pisania, 350 h 41 min, obrona 21.06.2027. „Za Tobą” to godziny z dni, które minęły, nie wykonanie, bo pisania się nie odhacza |
| Skupienie nauki | cały ekran: czas do końca, strony, zadania, blok poprzedni i następny, minutnik 53 min z pauzą, „Blok wykonany” |

**Telefon:** jedna kolumna, zakładki przewijane w poziomie, przyciski co najmniej 44 px. **Komputer:** dwie kolumny od 1280 px, układ pośredni od 1000 px.

## 2. Pliki

- Dane i zapisy wspólne dla obu stylów: `src/modules/study_data.js` (wydzielone ze `study.js`), `src/core/calc/realization.js`.
- Widoki: `src/modules/study_hz.js`, `study_hz_kit.js`, `study_hz_plan.js`, `study_hz_stats.js`, `study_hz_thesis.js`, `study_focus_hz.js`.
- Części dla następnych modułów: `src/ui/hz-head.js` (nagłówek i zakładki), `src/ui/hz-chart.js` (suwak, krzywa, paski, legenda), `src/ui/horyzont-moduly.css`.
- Wybór widoku: `study.js`, jedno miejsce (`isHoryzont()`).

## 3. Zmiany w liczbach (tylko „Horyzont”)

**„Realizacja, 14 dni”** zastępuje „Szacunek końca”: odhaczone bloki z zaplanowanych od 14 dni do wczoraj. Dzisiejszy blok nie obniża wyniku, a wynik poniżej pełnego nigdy nie zaokrągla się do 100%.
W stylu „Poprzedni” szacunek zostaje.

## 4. Kontrole

Przebiegi lokalne 23.12.2026 (Chromium):

| Zestaw | Wynik |
|---|---|
| Lint, typy, jednostkowe | czyste; 358 zaliczonych, 0 błędów |
| E2E w stylu „Poprzedni” | 1818 / 1818 |
| E2E modułów w „Horyzoncie” (`LOOK=moduly`) | 1816 / 1816 |
| Nauka i skupienie (`horyzont_moduly.py`, nowy zestaw) | zapisy 26, widoki 46, skupienie 23, rozmiary 12, język 2, kontrast 8 — bez błędów |
| „Dziś”, pasek, przełącznik stylu, kontrast (`horyzont.py`, `horyzont_dzis.py`) | bez błędów |
| Dostępność (axe, „Horyzont”, 390 i 1280 px, oba motywy) | 0 naruszeń, bez przewijania w poziomie |
| Trening (oba style), synchronizacja, chmura, plan dnia, `cfa_smoke`, dokumenty PDF | bez błędów |
| Strażnik wizualny wobec `main` | 240 zrzutów; „Poprzedni”: tylko wiersz „Styl” w Ustawieniach (zmiana z D-127); „Horyzont”: Nauka, skupienie nauki, ten sam wiersz i kolumna szczegółów w „Dziś” (8 px) |
| Budżety | 9 / 9 |

WebKit (silnik Safari) jest sprawdzany tylko w CI — w kontenerze roboczym nie ma tej przeglądarki.

Usterki znalezione i naprawione przed oddaniem: nachodzące szczegóły bloku w kalendarzu na komputerze, ucięte „121 dni” i fakty przy 1000 px, za mały kontrast podpisu „dni”, tekst wychodzący
poza pole przy piśmie 125%, pigułka „na żywo” powtarzająca panel bieżącego bloku i zasłaniająca listę.

## 5. Budżet wydajności

Arkusz stylów 335 KB (limit podniesiony z 330 do 345), jeden plik 2269 KB (z 2260 do 2285). Powód: nowy arkusz (ok. 30 KB) i kod widoków. Kod JS 1141 KB, start z pustym dziennikiem 193 ms, przy
50 tys. zdarzeń 2,0 s, czas reakcji 38 ms.

## 6. Ograniczenia

- Niesprawdzone na prawdziwym iPhonie i MacBooku.
- Tydzień i Miesiąc w „Dziś”, Trening, Zapasy oraz skupienie treningu i gotowania mają jeszcze stary układ.
- Po egzaminie nagłówek na telefonie pokazuje trzy fakty zamiast czterech, więc jedno pole zostaje puste.
