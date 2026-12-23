# Raport D-131: „Horyzont”, etap 5 — pozostałe ekrany (23.12.2026)

Po tej części **każdy ekran ma układ „Horyzontu”**. Styl „Poprzedni” zostaje do wyboru w Ustawieniach. Dane, zdarzenia, synchronizacja i teksty źródłowe bez zmian.

## 1. Co się zmieniło

| Ekran | Opis |
|---|---|
| Kalendarz | siatka miesiąca z wieżami bloków nauki, legenda działa jak filtr, podgląd wybranego dnia |
| Pielęgnacja | pory dnia, tydzień, produkty, plan i tryb rutyny z odliczaniem „odczekaj”; okna edycji i eksport wspólne dla obu stylów |
| Więcej | pole na każdy moduł spoza dolnego paska: bieżąca wartość i mały rysunek z tych samych danych co w module; także praca dyplomowa i widok na stojak |
| Ustawienia | trzy podglądy motywu z sylwetką dzisiejszego dnia, przełącznik ruchu, trzy miejsca dolnego paska; klucze i wartości bez zmian |
| Bezpieczeństwo żywności | termometr z granicami temperatur, limity na wspólnej skali czasu, pełna tabela, poradnik ze spisem |
| Plan rekompozycji | bieżąca faza z kaloriami dzień po dniu, spis sekcji z trafieniami szukania, artykuł z tabelami; pakiet prywatny jak dotąd |
| Dane i synchronizacja | liczba zdarzeń, zapisy z 60 dni, dziennik według rodzaju, te same sekcje i przyciski w dwóch kolumnach |

## 2. Poprawki przy okazji

- Plakietka w pasku górnym nie pokazuje „Za chwilę synchronizacja”, gdy chmura nie jest skonfigurowana (oba style).
- Daty w diagnostyce i w podglądzie importu w polskim zapisie zamiast rrrr-mm-dd (oba style).
- Pole „Powtórz hasło szyfrowania” na drugim urządzeniu pozostaje ukryte (błąd nowego arkusza znaleziony w teście chmury, przed publikacją).
- „Czas treningu” bez tła termometru: dwa ekrany miały tę samą nazwę klasy. Nowy test wykrywa takie kolizje na wszystkich ekranach.
- „Więcej działań” w Zapasach nie zamyka się po zapisie stanu.
- Podpisy „Śniadanie” i „Przekąska” na wykresie posiłków mieszczą się w polu na telefonie 375 px także przy innym zaokrąglaniu liter (wykryte w CI, odtworzone z `--font-render-hinting=full`).
- Rok: daty listy „Przed Tobą” mają pełną kolumnę; Zapasy na telefonie z pismem 125%: data zakupów, która nie mieści się do krawędzi, zostaje samą kreską.
- Plakietka synchronizacji po zmianie ekranu od razu pokazuje ostatni stan, bez chwili pustego pola (oba style).

## 3. Pliki

`kalendarz_data.js`, `kalendarz_hz.js`, `pielegnacja_data.js`, `pielegnacja_edit.js`, `pielegnacja_hz.js`, `pielegnacja_focus_hz.js`, `wiecej_hz.js`, `src/ui/settings_hz.js`, `bezpieczenstwo_hz.js`,
`rekompozycja_hz.js`, `wiedza_hz.js`, `wiedza_tab_hz.js`, `dane_hz.js`; reguły: `horyzont-system.css`, `horyzont-wiedza.css`, `horyzont-dane.css`. Testy: `horyzont_system.py`, `horyzont_ekrany.py`.

## 4. Kontrole (D-129–D-131 razem)

Przebiegi lokalne 23.12.2026 (Chromium) i WebKit w CI:

| Zestaw | Wynik |
|---|---|
| Lint, typy, jednostkowe | czyste; 381 zaliczonych, 0 błędów |
| E2E w stylu „Poprzedni” | 1818 / 1818 |
| E2E `LOOK=moduly` (Dane i okna w „Horyzoncie”) | 1818 / 1818 |
| Działanie ekranów „Horyzontu” | „Dziś” 105, Nauka 117, Trening 85, Zapasy 63, Dieta 76, Czas 50, System 217 — bez błędów |
| Wygląd każdego ekranu (`horyzont_ekrany.py`) | 12 modułów × 22 kontrole: 320–1920 px, pismo 125%, cele dotyku, język, kontrast — bez błędów |
| Kontrast z pikseli w całej aplikacji | 390 i 1280 px, oba motywy: ok. 40 tys. wierszy tekstu, 0 poniżej progu |
| Dostępność (axe, oba style, 390 i 1280 px, oba motywy) | 0 naruszeń, bez przewijania w poziomie |
| Trening: arkusze i dziennik (oba style) | 118 / 118 w każdym |
| Synchronizacja plikiem i aktualizacja kodu (oba style) | 23 / 23 w każdym |
| Synchronizacja w chmurze, serwer testowy (oba style) | 100 / 100 w każdym |
| Strażnik wizualny wobec `main` | styl „Poprzedni”: 120 zrzutów, **0 różnic** |
| Plan dnia, nauka (`cfa_smoke`), dokumenty PDF | bez błędów |
| Silnik Safari (CI, commit `4e87d70`) | aplikacja w obu stylach 249 / 249, zestawy ekranów „Horyzontu” bez błędów |

Usterki znalezione tymi kontrolami i naprawione przed oddaniem: §2.

Po publikacji (commit `f10909a`, 23.12.2026) poprawione same testy, aplikacja bez zmian: w silniku Safari na maszynie CI jedna kontrola Zapasów czytała
ekran sprzed zapisu do bazy. Zestawy „Horyzontu” czekają teraz na koniec zapisu (`idle` w `tests/e2e/horyzont.py`), a tryb `SAVE=400` opóźnia każdy zapis
i wykrywa takie miejsca lokalnie. Wszystkie zestawy przechodzą zwykle, z `LATE=300` i z `SAVE=400`.

Tego samego dnia poprawiony nagłówek „Dane” (na gałęzi roboczej, wejdzie z następną publikacją): identyfikator urządzenia jest losowy i złożony z szerokich liter („dqwvmmmzs”)
wychodził poza okno telefonu przy piśmie 125%. Teraz się łamie, a typowy wygląda jak wcześniej. W testach „Horyzontu” identyfikator ma zawsze najszersze litery, więc wynik nie zależy od losu.
Druga poprawka jest tylko w testach: kontrole „wybór zostaje po przeładowaniu” przeładowują stronę przez `przeladuj` (`tests/e2e/pamiec.py`), bo Chromium przy pliku otwartym z dysku
gubi czasem (ok. 1 raz na 90) zapis sprzed chwili. Aplikacja, która sama kasowałaby ustawienie, nadal nie przejdzie tej kontroli.

## 5. Budżet wydajności

Limity podniesione świadomie, bo w pakiecie są dwa pełne układy: arkusz 462 KB (limit 475, było 345), jeden plik 2546 KB (limit 2600, było 2285), JS po kompresji 349 KB (limit 365, było 340),
JS 1292 KB (limit 1400 bez zmian). Szybkość się nie pogorszyła: start z pustym dziennikiem 191 ms, przy 50 tys. zdarzeń 1,4 s, reakcja na dotknięcie 24 ms, najwięcej 1108 węzłów na ekranie.
Po usunięciu stylu „Poprzedni” limity można obniżyć.

## 6. Ograniczenia

- Niesprawdzone na prawdziwym iPhonie i MacBooku.
- Dwa style obok siebie podwajają kod widoków. Decyzja, czy „Poprzedni” może zniknąć, należy do użytkownika (`HORYZONT.md` §14).
- Przy szerokości 320 px podpisy w dolnym pasku są skracane.
