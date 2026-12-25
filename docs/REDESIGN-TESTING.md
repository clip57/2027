# REDESIGN-TESTING — testy, wyniki, kryteria akceptacji, weryfikacja ręczna

## 1. Zestawy testów
| Zestaw | Komenda | Co sprawdza | Wymaga |
|---|---|---|---|
| Jednostkowe | `npm test` | rdzeń: daty, resolver, zużycie, zapasy, dieta, suplementy, trening, Meal Prep, mięśnie, zapis, synchronizacja, zgodność w przód; tokeny wyglądu (identyczne bloki motywu ciemnego, kontrast 30 par w obu motywach — D-110: +7 par przycisku `--btn`, gradientu `--accent-hi`, aktywnej zakładki); upływ czasu punktu planu (`day-clock.test.mjs`, D-110) | Node 22 |
| Weryfikacja danych | `npm run verify` | zgodność `src/data/*.json` z plikami źródłowymi (407 kontroli) | **`SOURCES_DIR`** (pliki użytkownika — brak w repo) |
| E2E | `npm run build && npm run e2e` | wszystkie moduły w 2 wariantach buildu (web przez http://localhost:8765, jeden plik przez file://) × 390 px (mobile, dotyk) / 1280 px; brak przewijania w poziomie, brak artefaktów „null/false/undefined/NaN”, cele dotykowe ≥ 44 px (widok Dane na 390 px), funkcje modułów, trwałość zapisu, eksport/import, offline (SW), kontrast odhaczonych elementów, linki w obrębie strony, sygnatury modułów | Python 3, Playwright ≥ 1.56, Chromium; `SOURCES_DIR`, `PRIVATE_PACK` opcjonalnie — bez nich dane syntetyczne (D-065) |
| Synchronizacja i aktualizacja | `npm run e2e:sync` | 2 oddzielne profile (osobne bazy): sync w obu kierunkach, niezależne zmiany, brak duplikatów, ostrzeżenie o starszym pliku, zdarzenia z nowszej wersji (baner, brak utraty), aktualizacja kodu tylko za zgodą, offline po aktualizacji, przejście ze starego SW | jw.; **przebudowuje `dist/` kilka razy** (na końcu przywraca zwykły build); porty 8791 |
| Synchronizacja w chmurze | `npm run e2e:cloud` (sam buduje wariant z CSP dla lokalnego serwera — D-108/U7 — i przywraca zwykły build) | lokalny fałszywy serwer Supabase (`tests/e2e/fake_supabase.py`, CORS, RLS, rotacja tokenów, indeks numerów) + 2 profile Chromium (390 ciemny / 1280 jasny z zegarem Playwright) + druga karta + plik `2027.html`: konfiguracja (odrzucenie klucza sekretnego), logowanie, hasło szyfrowania, przełącznik automatu (wyłączony: zero zapytań bez kliknięcia), automatyczna wysyłka i grupowanie serii zmian, pierwsza synchronizacja po haśle, powrót do aplikacji, powrót sieci, konflikt, dwie karty (A4), brak przerysowania w trakcie wpisywania, transfer pustej rundy, baner wstrzymania, brak treści jawnej na serwerze, wygasły token, wylogowanie, odłączenie; automatyczne pobieranie zmian D-085 (30 s komputer / 60 s telefon, bezczynność 5 min, powrót do okna ≤ 1/10 s, offline, przełącznik, wstrzymanie, sprawdzenie bez zmian ≤ 4 B); axe, przewijanie i cele dotykowe w każdym kroku (100 kontroli) | jw.; porty 8793 i 54329 |
| Poprawki audytu (D-107) | w `npm run e2e` — `run_d107` | B1 „Cofnij” (760 g po pomyłce, drugie „Cofnij” bez przywracania błędu, zerowanie jako jedna operacja), B2 puste pole „Stan”, B3 „Teraz” o 10:03 w miejscu i zmiana dnia (zegar i powrót do aplikacji), B4 stoper po 25 h, B5 `.ics`, B6 MPW w czwartki 16:00, B7 ikona „monitor”, B8 seria tygodni, B9 sloty Pielęgnacji, B10 dwie karty bez nowych połączeń IndexedDB (web) | — |
| Ryzyka i ulepszenia audytu (D-108) | w `npm run e2e` — `run_d108` | U7 CSP bez `localhost`, U6 zadania MPW wczytane dopiero w module (web: 1 zapytanie, `2027.html`: 0), U4 tygodnie w Treningu (← → na komputerze, „Ten tydzień”, pierwszy tydzień planu), U3 skróty `g k / p / e / n` (przed i po 12.11), U1 „Czas własny” i slot „Nauka MPW”, R2 blokada pliku postępu z innego planu i opis bloków, U8 przywrócenie stanów Zapasów z kopii i „Cofnij”; D-109: 31.12 bez zakupów, 01.01 bez treningu z blokami MPW; axe na nowych widokach i oknach — oba warianty buildu | — |
| System 2.0 (D-110) | w `npm run e2e` — `run_d110` | D-112: brak animacji nieskończonych w „Dziś”, przeciąganie arkusza za treść (w dół zamyka, w górę nie), zakładka bieżącego modułu — na górę bez przerysowania, `scrollRestoration = manual`; „Teraz”: „zostało N min” i upływ punktu `--el` (zegar 19.10 10:40), odliczanie w miejscu po 65 s (bez przerysowania), poświata `data-domain`; kolejność „Teraz” → „Wymaga uwagi”; jednostka KPI; gradient pierścienia; przewinięcie: nowy moduł od góry, „Wstecz” przywraca; wejście ekranu tylko przy zmianie trasy (nie po zapisie); „Widok” CFA w jednym wierszu; telefon: pływający pasek dolny, pasek tytułu po przewinięciu, arkusz — krótkie przeciągnięcie wraca, długie zamyka; komputer: poświata kursora, zmiana motywu z odsłonięciem (wybór zapisany od razu, tło `#f3f4f7`), axe w obu motywach | — |
| System 3.0 „Precision” (D-113) | w `npm run e2e` — `run_d113` | Ustawienia (akcent zapamiętany od startu, axe), brak stanów ujemnych w Zapasach, tryb zakupów (grupy wg kategorii, odhaczenie zapisane po przeładowaniu, „Kupione” z inną ilością, „Cofnij”), szczegóły pozycji (wykres), dawki Suplementacja ↔ Dziś (bez dublowania nazw, D-041), podgląd dnia w Kalendarzu, wykres postępu i mapa wykonania CFA, licznik 53 min, ⌘K (lista poleceń, data → dzień), pasek górny, brak błędów JS | — |
| Zapisy i układ (D-124) | w `npm run e2e` — `run_d124` | 32 widoki z danymi syntetycznymi: bez kropki dziesiętnej przed jednostką, „ %”, daty technicznej, emoji (tekst, `title`, `aria-label`, `placeholder`) i systemowego pola wyboru; nazwa na środku przełącznika; przyciski dni w jednym rzędzie z odstępem; znaczniki planu Nauki w jednym rzędzie; strzałka w wierszu „Nauka MPW”; jeden kolor MPW w module, „Dziś” i Kalendarzu; „52,5” w całości w trybie skupienia; wykresy Statystyk na szerokość kart | — |
| „Horyzont” (D-125) | `npm run build && npm run e2e:horyzont` (części: `przelacznik`, `kontrast-390`, `kontrast-1280`, `miesci`, `webkit`) | przełącznik w Ustawieniach (domyślnie „Horyzont” — D-127, od razu, po przeładowaniu, powrót bez śladu, bez zdarzeń), krój pobierany dopiero po włączeniu, niebo narysowane i zależne od godziny, kontrast tekstu z pikseli (29 widoków i „Dziś” o 9 porach × 390/1280 px × 2 motywy), teksty mieszczą się jak w obecnym wyglądzie (375 px) | numpy, pillow; w CI: po a11y i w zadaniu WebKit |
| „Dziś” i pasek w „Horyzoncie” (D-126) | `npm run build && python3 tests/e2e/horyzont_dzis.py [zapisy] [skale] [pasek] [obecny] [jezyk] [kontrast-390] [kontrast-1280]` albo `webkit` (część `npm run e2e:horyzont`) | zapisy z panelu i wierszy (blok, seria, dawka, krok, posiłek — porównane z plikami planu), linia dnia z klawiatury i dotyku, dni minione, przyszłe i poza planem, ukrywanie kart, kapsuła i „Nauka”, brak śladu w obecnym wyglądzie, odmiana przy liczbach w 11 dniach i porach, kontrast z pikseli | Chromium albo WebKit; numpy, pillow |
| Nauka i skupienie w „Horyzoncie” (D-128) | `npm run build && python3 tests/e2e/horyzont_moduly.py [zapisy] [widoki] [skupienie] [rozmiary] [jezyk] [kontrast-390] [kontrast-1280]` albo `webkit` (część `npm run e2e:horyzont`) | zapisy porównane ze stylem „Poprzedni” (te same zdarzenia), liczby z plików planu, suwaki, zakładki i adresy, praca dyplomowa, skupienie z minutnikiem, mieszczenie się tekstów 320–1920 px i przy piśmie 125%, pola ≥ 44 px, odmiana przy liczbach, kontrast z pikseli | Chromium albo WebKit; numpy, pillow |
| Ekrany „Horyzontu” z etapów 3–5 (D-129–D-131) | `python3 tests/e2e/horyzont_trening.py`, `horyzont_zapasy.py`, `horyzont_dieta.py`, `horyzont_czas.py`, `horyzont_system.py` — każdy z częściami jako argumentami (opis w nagłówku pliku); część `npm run e2e:horyzont`; `ENGINE=webkit` — w silniku Safari | działanie każdego modułu, zapisy porównane ze stylem „Poprzedni” (te same zdarzenia), liczby z plików danych, adresy, „Cofnij”, minutniki, okna | Chromium albo WebKit |
| Wygląd ekranów „Horyzontu” (D-129–D-131) | `python3 tests/e2e/horyzont_ekrany.py [moduł…] [rozmiary] [jezyk] [kontrast]` | każdy moduł przy 320–1920 px i piśmie 125%, cele dotyku ≥ 44 px, odmiana i zapis liczb w wielu dniach, kontrast z pikseli w obu motywach | numpy, pillow |
| **Styl w testach (D-127)** | zmienna `LOOK` (`tests/e2e/look.py`): brak albo `instrument`, `moduly`, `horyzont` | `npm run e2e`, trening, sync, chmura, `cfa_smoke` — domyślnie styl „Poprzedni”; `npm run e2e:moduly` — te same kontrole, w „Horyzoncie” Dane i okna (pozostałe ekrany mają własne zestawy, D-131). `E2E_PART=1/4` dzieli `e2e.py` na części z osobnymi portami, do uruchamiania równolegle; `LOOK=horyzont npm run e2e:trening` i `LOOK=horyzont npm run e2e:webkit`. Celowe różnice rozdziela `look.HZ` | — |
| CI — „Testy 2027” | `.github/workflows/testy.yml` (push poza `main`, PR, wywołanie z `pages.yml`) | jednostkowe, `plan_check`, `verify_all --data-only`, budowa, `cfa_smoke`, E2E, a11y, Trening, `e2e:sync`, `e2e:cloud` — przed każdą publikacją na `main` (błąd zatrzymuje wdrożenie) | Python 3.12 + Playwright 1.56 (instalowane w CI) |
| Trening: arkusze i dziennik sesji | `npm run build && npm run e2e:trening` | arkusze System kolana i Sauna (D-105); dziennik sesji (D-106; bez sekcji Kolano — D-111): zapis pól, zakres, przeładowanie, cofnięcie, sekcje wg dnia, Historia, axe — 390 ciemny / 1100 jasny | — |
| Dostępność | `npm run build && npm run a11y` | (D-110: przed axe oczekiwanie na koniec animacji czasowych — wejście ekranu, okna; pomijane nieskończone i sterowane przewijaniem) axe-core WCAG 2.1 A/AA na 20 widokach + 7 stanach interakcji (`STATES`: odhaczona seria, blok CFA, krok Meal Prep, rozwinięte sekcje poradnika/Rekompozycji/Diety, okno techniki) × 390/1280 px × motyw jasny/ciemny (108 przebiegów) + przewijanie w poziomie | jw. |

Kolejność po każdej zmianie w Fazie 5: `npm run build && npm test && npm run e2e && npm run a11y`;
dodatkowo `npm run e2e:sync`, jeśli zmiana dotyka `src/app.js`, `src/core/**`, `tools/build.mjs`, `src/modules/dane.js`;
`npm run e2e:cloud`, jeśli dotyka `src/core/sync/**`, `src/core/storage/**`, `src/modules/dane*.js` albo `src/app.js`.

## 2. Wyniki regresji

### D-126 — etap 2 „Horyzontu” (22.12.2026, konfiguracja B)
| Zestaw | Wynik |
|---|---|
| `npm test` | 349 / 350 (1 pominięty — wymaga plików użytkownika) |
| `npm run e2e` (obecny wygląd) | 1818 / 1818 |
| `horyzont.py` / `horyzont_dzis.py` / oba w `webkit` | 37 / 37, 105 / 105, 24 / 24 i 70 / 70 |
| `npm run a11y` (oba wyglądy) / `e2e:webkit` / `e2e:trening` / `cfa_smoke` | 0 naruszeń / 249 / 249 / 0 błędów / 0 błędów |
| `npm run e2e:sync` / `e2e:cloud` / `budget` / `pdf:smoke` | 23 / 23 / 100 / 100 / 9 / 9 / poprawny |
| Strażnik wizualny (obecny wygląd, baza `470ead2`) | 120 zrzutów, 0 różnic |

### D-125 — etap 1 „Horyzontu” (22.12.2026, konfiguracja B)
| Zestaw | Wynik |
|---|---|
| `npm test` | 339 / 340 (1 pominięty — wymaga plików użytkownika) |
| `npm run e2e` | 1816 / 1816 (obecny wygląd); z „Horyzontem” różnice tylko zamierzone |
| `npm run e2e:horyzont` / `webkit` | 37 / 37 / 24 / 24 |
| `npm run a11y` (oba wyglądy) / `e2e:webkit` / `e2e:trening` / `cfa_smoke` | 0 naruszeń / 249 / 249 / 0 błędów / 0 błędów |
| `npm run e2e:sync` / `e2e:cloud` / `budget` / `pdf:smoke` | 23 / 23 / 100 / 100 / 9 / 9 / poprawny |
| Strażnik wizualny (obecny wygląd, baza `7b2072f`) | 120 zrzutów, zmienione tylko Ustawienia |

### D-124 — etap 0 kierunku „Horyzont” (22.12.2026, konfiguracja B)
| Zestaw | Wynik |
|---|---|
| `npm test` | 318 / 319 (1 pominięty — wymaga plików użytkownika) |
| `plan_check.mjs` / `day_check.mjs` / `cfa_smoke.py` | 0 błędów |
| `npm run e2e` | 1816 / 1816 (`run_d124`: 17 kontroli na wariant) |
| `npm run a11y` / `e2e:webkit` / `e2e:trening` | 0 naruszeń / 249 / 249 / 0 błędów |
| `npm run e2e:sync` / `e2e:cloud` / `budget` / `pdf:smoke` | 23 / 23 / 100 / 100 / 9 / 9 / poprawny |

### D-113 — audyt 31.10.2026 i System 3.0 „Precision” (31.10.2026, konfiguracja B)
| Zestaw | Wynik |
|---|---|
| `npm test` | 266 / 266 (nowe: `checks`, `commands`, akcenty w `tokens`, etykiety stanów, K1) |
| `plan_check.mjs` / `verify_all.py --data-only` / `cfa_smoke.py` | 0 błędów (3 znane ostrzeżenia) / 0 błędów / 0 błędów |
| `npm run e2e` | 1577 / 1577 (`run_d113`: 37 kontroli na wariant) |
| `npm run a11y` / `e2e:trening` | 0 naruszeń / 0 błędów |
| `npm run e2e:sync` / `e2e:cloud` | 23 / 23 / 100 / 100 |
| Przegląd widoków (1233 renderów, 320–1920 px, daty 16.10.2026–30.03.2027) | 0 wartości ujemnych, NaN, `undefined`, „Invalid Date”; brak przewijania w poziomie |
| CI („Testy 2027” przebieg 17, „Publikacja 2027” przebieg 40) | sukces; opublikowane `7440e8b` |

### D-112 — iPhone: przewijanie, skoki strony, arkusz (25.10.2026, konfiguracja B)
| Zestaw | Wynik |
|---|---|
| `npm test` | 253 testy: 252 zaliczone, 1 pominięty (`SOURCES_DIR`) |
| `plan_check.mjs` / `verify_all.py --data-only` / `cfa_smoke.py` | 0 błędów (3 znane ostrzeżenia) / 0 błędów / 0 błędów |
| `npm run e2e` | 1524/1524 (D-112 w `run_d110`) |
| `npm run e2e:trening` / `e2e:sync` / `e2e:cloud` | 0 błędów / 23/23 / 100/100 |
| `npm run a11y` | 0 naruszeń, brak przewijania w poziomie |

### D-111 — dziennik sesji bez kolana, font skryptem, znacznik pielęgnacji, akcje na Node 24 (25.10.2026, konfiguracja B)
| Zestaw | Wynik |
|---|---|
| `npm test` | 253 testy: 252 zaliczone, 1 pominięty (migracja ZAPASY — `SOURCES_DIR`); nowe: `fonts.test.mjs` (4), D-111 w `trainlog.test.mjs` i `care.test.mjs` |
| `plan_check.mjs` / `verify_all.py --data-only` / `cfa_smoke.py` | 0 błędów (3 znane ostrzeżenia) / 13 kontroli, 0 błędów, 1 pominięta / 0 błędów |
| `npm run e2e` | 1519/1519 (w tym 27.12 — znacznik pielęgnacji w slocie 20:15) |
| `npm run e2e:trening` | 0 błędów (dziennik sesji bez kolana) |
| `npm run e2e:sync` | 23/23 |
| `npm run e2e:cloud` | 100/100 |
| `npm run a11y` | 0 naruszeń, brak przewijania w poziomie |

### System 2.0 — audyt designu (D-110; 24.10.2026, konfiguracja B)
| Zestaw | Wynik |
|---|---|
| `npm test` | 247 testów: 246 zaliczonych, 1 pominięty (migracja ZAPASY — `SOURCES_DIR`) |
| `plan_check.mjs` / `verify_all.py --data-only` / `cfa_smoke.py` | 0 błędów (3 znane ostrzeżenia D-101) / OK / 0 błędów |
| `npm run e2e` | 1517/1517 (w tym 28 kontroli `[D-110]`) |
| `npm run e2e:trening` | 0 błędów |
| `npm run e2e:sync` | 23/23 |
| `npm run e2e:cloud` | 100/100 |
| `npm run a11y` | 0 naruszeń w obu motywach, brak przewijania w poziomie |

### Plan CFA v7 i start 27.09.2026 (D-090; 26–27.09.2026, konfiguracja B)
| Zestaw | Wynik |
|---|---|
| `npm test` | 180 testów: 179 zaliczonych, 1 pominięty (migracja ZAPASY — `SOURCES_DIR`) |
| `npm run e2e` | 1167/1167 |
| `npm run e2e:sync` | 21/21 |
| `npm run e2e:cloud` | 100/100 |
| `npm run a11y` | 0 naruszeń, brak przewijania w poziomie |

### MPW v8, weekendy, tydzień 28.09 (D-096; 29.09.2026)
| Zestaw | Wynik |
|---|---|
| `npm test` | 206 testów: 205 zaliczonych, 1 pominięty |
| `npm run e2e` | 1382/1382 (zegar `run_features` i a11y: 05.10.2026 10:00 — tydzień 28.09 ma wyjątki) |
| `npm run e2e:sync` | 23/23 |
| `npm run e2e:cloud` | 100/100 |
| `npm run a11y` | 0 naruszeń (także weekendy D-096) |

### Plan MPW (D-095; 29.09.2026)
| Zestaw | Wynik |
|---|---|
| `npm test` | 203 testy: 202 zaliczone, 1 pominięty; nowy `plan-mpw.test.mjs` |
| `npm run e2e` | 1368/1368 (nowy blok `run_mpw`) |
| `npm run e2e:sync` | 23/23 |
| `npm run e2e:cloud` | 100/100 |
| `npm run a11y` | 0 naruszeń (widoki MPW, karta w „Dziś”) |

### Moduł Pielęgnacja i niedziela z basenem (D-094; 28.09.2026)
| Zestaw | Wynik |
|---|---|
| `npm test` | 194 testy: 193 zaliczone, 1 pominięty; nowy `care.test.mjs` |
| `npm run e2e` | 1306/1306 (nowy blok `run_care`) |
| `npm run e2e:sync` | 23/23 (pielęgnacja w obu kierunkach) |
| `npm run e2e:cloud` | 100/100 |
| `npm run a11y` | 0 naruszeń (widoki i stany modułu) |

### Etap 4: P1, P2 (D-092; 27.09.2026)
| Zestaw | Wynik |
|---|---|
| `npm test` | 188 testów: 187 zaliczonych, 1 pominięty; nowy `reduce-incremental.test.mjs` (równoważność z `reduce()` sprzed P1) |
| `npm run e2e` | 1205/1205 (nowy blok `run_p2`: punktowe odświeżanie = pełne przerysowanie, fokus) |
| `npm run e2e:sync` | 21/21 |
| `npm run e2e:cloud` | 100/100 |
| `npm run a11y` | 0 naruszeń, brak przewijania w poziomie |

### Audyt — Etapy 0–3 (D-088, D-089; 25–26.09.2026, konfiguracja B)
| Zestaw | Wynik |
|---|---|
| `npm test` | 179 testów: 178 zaliczonych, 1 pominięty (migracja ZAPASY — `SOURCES_DIR`); nowe: diagnostics, attention, week, recall, ics, search, receipt, `recordMany`, D-088 |
| `npm run e2e` | 1171/1171 (nowe bloki `run_audit_fixes`, `run_etap2`, `run_etap3`; 320 px na wszystkich trasach) |
| `npm run e2e:sync` | 21/21 (CSP: `wait_js` zamiast `wait_for_function`) |
| `npm run e2e:cloud` | 100/100 (axe przez CDP) |
| `npm run a11y` | 0 naruszeń, brak przewijania w poziomie (26 widoków + 22 stany × 2 szerokości × 2 motywy) |

### Synchronizacja automatyczna w chmurze — D-084 (25.09.2026, konfiguracja B — bez plików użytkownika, fałszywy serwer Supabase)
| Zestaw | Wynik |
|---|---|
| `npm test` | 135 testów: 134 zaliczone, 1 pominięty (migracja kopii ZAPASY — wymaga `SOURCES_DIR`), 0 niezaliczonych; nowe: `cloud-auto` (15) |
| `npm run e2e` | 956/956 (po poprawce strefy czasowej w `expected_stock` — wcześniej 12 fałszywych błędów między 22:00 a 24:00 UTC, także na niezmienionym `60d20ec`) |
| `npm run e2e:sync` | 21/21 |
| `npm run e2e:cloud` | 77/77 (automat: wysyłka po zmianie, grupowanie, powrót do aplikacji, powrót sieci, dwie karty — test wykrywa cofnięcie poprawki A4, wpisywanie, baner, transfer) |
| `npm run a11y` | 0 naruszeń, brak przewijania w poziomie |
| Zrzuty | sekcja chmury i baner: 375/390 ciemny, 1280/1440 jasny — bez przewijania w poziomie |
| Safari/WebKit | niedostępny w środowisku (tylko Chromium) — analiza zgodności `docs/SYNC_CHMURA.md` §6.4, kontrola ręczna §6.5 |

### Synchronizacja w chmurze — Etap 2 (24.09.2026, konfiguracja B — bez plików użytkownika, fałszywy serwer Supabase)
| Zestaw | Wynik |
|---|---|
| `npm test` | 120 testów: 119 zaliczonych, 1 pominięty (migracja kopii ZAPASY — wymaga `SOURCES_DIR`), 0 niezaliczonych |
| `npm run e2e` | 956/956 |
| `npm run e2e:sync` | 21/21 |
| `npm run e2e:cloud` | 49/49 (w tym axe w 5 stanach sekcji chmury, 390 ciemny i 1280 jasny) |
| `npm run a11y` | 0 naruszeń, brak przewijania w poziomie |
| `schema.sql` + `check.sql` | sprawdzone na lokalnym PostgreSQL 16 z imitacją `auth.uid()` i ról: `anon` bez dostępu, izolacja użytkowników, brak UPDATE, wstawianie z pominięciem duplikatów, `check.sql` wykrywa nadane UPDATE |

### Faza 5 — moduły 5–9: Meal Prep, Suplementacja, Bezpieczeństwo, Rekompozycja, Dane (24.09.2026, konfiguracja B)
Build: **OK** — wersja `0.2.0+276680fffc`; `dist/web/app.*.js` 688 KB; `dist/single/2027.html` 834 KB.

| Zestaw | Wynik |
|---|---|
| Jednostkowe | 89 uruchomionych · **88 zaliczonych · 0 niezaliczonych · 1 pominięty** (migracja prawdziwej kopii ZAPASY) |
| Weryfikacja danych | **nieuruchomiona** (wymaga `SOURCES_DIR`) |
| E2E | **956 kontroli · 956 zaliczonych · 0 niezaliczonych · 0 pominiętych bloków** (+33) |
| Synchronizacja i aktualizacja | **21 kontroli · 21 zaliczonych · 0 pominiętych** |
| Dostępność | 136 przebiegów (20 widoków + 14 stanów × 2 szerokości × 2 motywy), z danymi syntetycznymi · **0 typów naruszeń** · przewijanie w poziomie: **brak** |

Nowe kontrole: `tests/unit/prep-supp.test.mjs` (`coverage`); E2E — składniki na jutro w Meal Prep i oznaczenia kart, zapas
suplementów i „Kupione”, link przechowywania z Zapasów, minione / następna pora suplementów (zegar 10:00), bieżąca karta Meal
Prep, wyszukiwanie i „Rozwiń wszystko” w Rekompozycji, „Wyczyść filtry” w Bezpieczeństwie, synchronizacja jako pierwsza sekcja
Danych; cele dotykowe ≥ 44 px we wszystkich 10 modułach na 390 px (wykryły i pozwoliły naprawić 71 + 3 za małe elementy
rozwijane). Test Meal Prep czyta progi z `textContent` (tabele w zwiniętych panelach). a11y: stany „wyszukiwanie w planie”,
„filtr produktów”, „rozwinięte tabele”.

### Faza 5 — Dieta i Zapasy (24.09.2026, konfiguracja B)
Build: **OK** — wersja `0.2.0+b6d6a8961c`; `dist/web/app.*.js` 681 KB; `dist/single/2027.html` 821 KB.

| Zestaw | Wynik |
|---|---|
| Jednostkowe | 87 uruchomionych · **86 zaliczonych · 0 niezaliczonych · 1 pominięty** (migracja prawdziwej kopii ZAPASY) |
| Weryfikacja danych | **nieuruchomiona** (wymaga `SOURCES_DIR`) |
| E2E | **923 kontrole · 923 zaliczone · 0 niezaliczonych · 0 pominiętych bloków** (+38 względem Treningu/CFA) |
| Synchronizacja i aktualizacja | **21 kontroli · 21 zaliczonych · 0 pominiętych** (scenariusz korzysta z przebudowanych wierszy Zapasów) |
| Dostępność | 124 przebiegi (20 widoków + 11 stanów × 2 szerokości × 2 motywy), z danymi syntetycznymi · **0 typów naruszeń** · przewijanie w poziomie: **brak** |

Kontrola wizualna: Dieta i Zapasy na 375 px (ciemny, jasny) i 1440 px (jasny, ciemny); regresja wyglądu Dziś, Suplementacji, Treningu —
bez zmian układu, brak przewijania w poziomie.

Nowe kontrole: `tests/unit/diet-stock.test.mjs` (3: `mealTimes`, `nextMeal`, `runway`); E2E (dane syntetyczne) — pasek stanu
magazynu, karta „Do kupienia”, „Kupione” zdejmuje pozycję z listy, pasek zapasu z kreską zakupów, „Więcej” z korektami porcji
i pozostawanie rozwiniętym po zapisie, korekta dnia rozwinięta po zapisie, oznaczenia składników w Diecie; E2E z zegarem —
następny posiłek (10:00 → przekąska 11:15), kolejność godzin w nawigacji, „Pokaż skład”, inny wariant bez karty; cele dotykowe
≥ 44 px także dla `summary`, `a.chip`, `.dt-nav-a` w Treningu, CFA, Diecie i Zapasach. a11y: przed audytem import syntetycznej
kopii zapasów (statusy, paski, ostrzeżenia w Diecie widoczne dla axe), nowe stany „rozwinięte korekty i szczegóły”, „filtr pilnych”.
Zmienione nazwy przycisków Zapasów w testach: „Zakupy”, „Kopia”, „Cofnij”, „Historia” (ikony zamiast emoji), korekty dnia bez emoji
i w zwiniętej sekcji `.daycard` (test najpierw ją rozwija).

### Faza 5 — Trening i CFA (24.09.2026, konfiguracja B)
Build: **OK** — wersja `0.2.0+4830b6b2a4`; `dist/web/app.*.js` 674 KB (+7 KB: licznik, karty, 5 ikon); `dist/single/2027.html` 801 KB.

| Zestaw | Wynik |
|---|---|
| Jednostkowe | 84 uruchomione · **83 zaliczone · 0 niezaliczonych · 1 pominięty** (migracja prawdziwej kopii ZAPASY) |
| Weryfikacja danych | **nieuruchomiona** (wymaga `SOURCES_DIR`) |
| E2E | **885 kontroli · 885 zaliczonych · 0 niezaliczonych · 0 pominiętych bloków** (+39 nowych z zegarem) |
| Synchronizacja i aktualizacja | **21 kontroli · 21 zaliczonych · 0 pominiętych** (przebieg po zmianach w `core/calc`; końcowa poprawka dotyczyła tylko CSS) |
| Dostępność | 116 przebiegów (20 widoków + 9 stanów × 2 szerokości × 2 motywy) · **0 typów naruszeń** · przewijanie w poziomie: **brak** |

Kontrola wizualna: 375 px (jasny), 390 px (ciemny), 1280 px (jasny), 1440 px (ciemny) — Trening z licznikiem przerwy, CFA z panelem
zaległych; brak przewijania w poziomie.

Nowe kontrole: `tests/unit/cfa-pace.test.mjs` (6: `cfaPace`, `restSeconds` — także każda przerwa w danych TRENING, `nextSet`);
E2E `run_features()` — przeglądarka z zegarem ustawionym na pn 28.09.2026 10:00 (Playwright `clock.install`), 2 konfiguracje
(web 390 px, jeden plik 1280 px): karta następnej serii, licznik przerwy (start, odliczanie z `fast_forward`, „+30 s”, koniec
ogłoszony czytnikom, „Pomiń”), przewinięcie do ćwiczenia, podsumowanie ukończonej sesji, brak licznika dla innego dnia; CFA — tempo
i zaległe (oczekiwania liczone z `cfa.json`), panel zaległych, odhaczenie zaległego, nawigacja dni, filtr „tylko zaległe”, filtr i
wyszukiwanie error logu, cele dotykowe ≥ 44 px w Treningu i CFA na 390 px. a11y: zegar jak wyżej, nowe stany „licznik przerwy”
i „filtr error logu”; zmienione nazwy przycisków: „Rozpocznij trening”, „Zakończ trening” (ikony zamiast ▶/⏹).

### Faza 5.0 (24.09.2026, konfiguracja B — bez plików użytkownika, jak w repozytorium; dane syntetyczne D-065)
Build: **OK** — wersja `0.2.0+4bd48a78e2` (końcowy przebieg; numer zmienia się z każdą zmianą kodu); `dist/web/app.*.js` 667 KB; `dist/single/2027.html` 790 KB.

| Zestaw | Wynik |
|---|---|
| Jednostkowe | 78 uruchomionych · **77 zaliczonych · 0 niezaliczonych · 1 pominięty** (migracja prawdziwej kopii ZAPASY — wymaga pliku) |
| Weryfikacja danych | **nieuruchomiona** (wymaga `SOURCES_DIR`) |
| E2E | **846 kontroli · 846 zaliczonych · 0 niezaliczonych · 0 pominiętych bloków** (bloki zapasów, Meal Prep, eksportu/importu i pakietu prywatnego wykonane na danych syntetycznych) |
| Synchronizacja i aktualizacja | **21 kontroli · 21 zaliczonych · 0 pominiętych** — 2 kolejne przebiegi stabilne |
| Dostępność | 108 przebiegów · **0 typów naruszeń** · przewijanie w poziomie: **brak** |

Konfiguracja A (z plikami użytkownika) **nie była uruchamiana** w Fazie 5.0 — ścieżka z prawdziwymi plikami pozostała
w testach bez zmian oczekiwań (55 zmian, banan od 240 g, 30 fragmentów pakietu); do potwierdzenia przy najbliższym uruchomieniu u użytkownika.
Wyniki z Faz 3–4 (A: 74/74, E2E 812/812, sync 19/19; B: 73+1 pominięty, E2E 516 + 4 pominięte bloki, sync 19 + 1 pominięty blok) — historyczne.

Nowe testy wykrywają błędy starego kodu (sprawdzone na kodzie sprzed poprawek): `tokens.test.mjs` — 2 z 4 testów niezaliczone
(brak tokenu tekstu na `--success`); `a11y.py` ze stanami — `color-contrast` dla `.tg-law` (ciemny) i szarego tekstu odhaczonego bloku CFA (jasny).

### Dane syntetyczne (D-065)
`tests/e2e/fixtures.py`: kopia w formacie ZAPASY v31 — stany = zużycie dzienne z katalogu × umowna liczba dni (1,5 / 3 / 6 / 12 / 25,
cyklicznie), data inwentaryzacji = wczoraj, 2 wpisy historii „[DANE TESTOWE]”; pakiet prywatny — 4 sekcje o poprawnej strukturze,
fragmenty dla każdego znacznika `{private:N}` z tekstem „[DANE TESTOWE] …”. Oczekiwane wartości (liczba zdarzeń, stan banana,
liczba fragmentów) liczone z tych samych danych. Pliki powstają w katalogu tymczasowym; nic nie trafia do repozytorium.

## 3. Kryteria akceptacji dla Fazy 5 (każdy moduł)
1. `npm run build` bez błędów; oba warianty (`dist/web`, `dist/single/2027.html`).
2. Jednostkowe: 0 niezaliczonych (pominięty wyłącznie test migracji bez `SOURCES_DIR`).
3. E2E: 0 niezaliczonych; liczba kontroli nie mniejsza niż przed zmianą (konfiguracja B: ≥ 846, 0 pominiętych bloków), chyba że raport wyjaśnia różnicę.
4. `npm run a11y`: 0 naruszeń, brak przewijania w poziomie, w obu motywach; nowy stan interakcji modułu (odhaczenie, rozwinięcie, okno) dopisz do `STATES`.
   `npm test` obejmuje `tokens.test.mjs` — nowy kolor tekstu dopisz do `PAIRS`.
5. `npm run e2e:sync` (jeśli dotyczy): 21/21.
6. Brak błędów w konsoli przeglądarki (E2E zbiera `pageerror` i `console.error`).
7. Zrzuty 375/390/1280/1440 px w motywie ciemnym i jasnym przejrzane; brak regresji wyglądu innych modułów.
8. Żadne dane, dawki, gramatury, godziny ani teksty merytoryczne nie zmienione; D-041/D-064 zachowane
   (w „Dziś” chondroityna widoczna dokładnie 2 razy dla dnia 2026-09-25).
9. Nowe style wyłącznie z tokenów; brak nowych kolorów wpisanych na sztywno.

## 4. Klasy CSS używane w selektorach testów (nie zmieniaj nazw)
`.actions .bm-p .bodymap .c-exam .c-mock .cal .cal-d .cfa-row .chart .chip .counter .counters .dash .data .day .dose-list
.dz-aside .dz-card .dz-kpis .ex .ex-map .ex-tech .fg-head .fig-svg .filters .form-grid .hero .hero-cfa .hero-tr .hist-item
.hist-list .inv .inv-item .is-min .log-item .log-list .meal .more-list .mp-next .mp-ring .mv-cues .mv-phase .nowcard .opt-note
.panel .pill-b .pills .prep-card .prep-list .priv-in .priv-miss .prog .quicklinks .rk-sec .safety-table .set .set-copy .set-h
.set-toggle .sf-card .sheet .sheet-head .shop-list .side .side-a .side-gl .slot .slot-items .slot-title .stats .tabs .tm
.tm-clock .tm-man .topic .topline .gd-card .gd-rt .more-ic .more-n .mp-jump .prep-list .cfa-row .set:not(.set-h)
.tr-next .tr-rest .tr-rest-t .tr-rest-n .tr-rest-next .cf-backlog .cf-search .cf-kinds .cfa-dayhead .hero-cfa
.dt-next .dt-nav-n .dt-stock .dt-alerts .dt-stock-b a.dt-today .zp-hbar .zp-shop .zp-buy-n .zp-buy-b .zp-run .zp-run-s .zp-more .daycard
.dn-sync .dn-cloud .dn-cloud-msg .dn-cloud-cfg .dn-sync-s .has-unsent .dn-cloud-auto .dn-cloud-auto-b .dn-cloud-pull-b .cloud-banner .inv-head .zp-more[open]
.kv .mode .m-pr .dz-outside .sp-outside .dz-past .dz-plan-h .dz-attn .wk-grid .wk-day .is-out .cf-past .cf-recall .cf-recall-chip
.mp-eve .mp-daynav .sheet-msg .toast #toast .skip-link .zp-empty .zp-hint #zp-q #zp-stan-hint .c-shop .inv-low .dn-diag .dn-diag-list
.dn-plain .dn-evict .dn-ics .gs-dialog .gs-input .gs-list .gs-hit .gs-t .gs-help .more-search .side-search .rc-preview
.pg-empty .pg-hero .pg-pora .pg-count .pg-check .pg-step .is-done .is-opt .pg-wait .pg-timer .pg-timer-t .pg-wday .pg-prod-card .pg-plan-i .pg-edit .slot-care
.hero-mpw .dz-mpw .cf-task .topic .tech-list .cal-d .c-mock .c-exam .log-item .wk-blocks
.dn .dn-phases .ks-actions .ks-alert .ks-crit .ks-row .is-alert .ph-list .sa-card .sa-steps .sa-timeline .sheet-text .tlog .tl-sec .tl-st .tl-derived .hist-d`
`.dz-now .dz-now-left .dz-now-prog .dz-now-bar .dz-kpi .unit .appbar .appbar-t #app.is-scrolled main[data-enter] html.vt-theme .ring-fg[stroke] .controls .seg` i atrybut `data-domain` na `<html>` (D-110; testy czekają na koniec animacji czasowych: `a.timeline !== document.timeline` pomijane)
`.day-strip .ds .ds.is-on .ds.is-today .tr-weeknav .slot.is-own .dz-plan .nowcard-t .dn-bk .dn-bk-list .dn-bk-rows .cf-task .cf-task-na` (D-108; przyciski „Przywróć stany Zapasów”, „Przywróć (N)”, linki „Poprzedni tydzień”, „Następny tydzień”, „Ten tydzień”, teksty „Czas własny”, „Nauka MPW”, „Bloki do oznaczenia”, „import zablokowany”)
`.topbar .tb-search .sync-chip .side-set .more-settings .set-sec .set-row .sb .sb-CRITICAL .mt .mt-strip .spark .donut .heat .saxis .toast-act .gs-cmd .gs-hit-cmd
.shop-dialog .shop-group .shop-q .zp-hist .zp-next .zp-out .dose-ck .sp-all .sp-taken .ex-prog .is-pr .dz-summary .dz-at-act .wk-exec .cf-progress .cf-timer .kl-preview .kl-open .kl-p-slots .kl-day.is-sel .dt-kcal-row .cf-free` (D-113; teksty „Raport”, „Cofnij tę zmianę”, „Kupione — dodaj do stanu”, „Otwórz w Dziś”, „Przejdź do dnia: …”, „przyjęte N / M”, „Postęp względem planu”, „Podsumowanie dnia”, „Rekord: szac. 1RM …”)
`.dl .dl-arc .dl-arc.is-now .dl-arc.is-past .dl-arc.is-pick .dl-v .dl-s .dl-t .dl-hand .dl-face-w .dl-elapsed .dz-dayface #live .lv-l .lv-v .tr-focus .fx .fx-set .fx-sc .fx-sc.is-done .fx-in .fx-num .fx-rest .fx-rest-t .gx-act .sf-facts .tr-head html[data-focus] html[data-oled] html[data-live]` (D-114; rola `slider` tarczy z `aria-valuetext` „HH:MM–HH:MM: tytuł (teraz)”, przyciski „Wydłuż przerwę o 30 s”, „Zakończ przerwę”, „Zakończ tryb skupienia”, „Powtórzenia: więcej”, „Seria wykonana”, „Tryb skupienia”, grupy „Głęboka czerń” i „Dźwięki interfejsu”, nagłówki „Statystyki treningów”, „Historia treningów”)
`.seg-wrap.is-view .cf-focus .mp-focus .fx-sc.is-done .fx-timer .fx-rest-n .ch-scrub .ch-scrub-t .chart.is-scrub .set-tabs .set-cards .dz-card h2 .dn-slot` (D-114 etap 2; przyciski „Blok wykonany”, „Krok wykonany”, „Tryb gotowania”, „Start minutnika 53 min…”, „Zatrzymaj minutnik…”, „Domyślne”, pola „Zakładka 1…4”, pole wyboru „Meal prep”)
`.seg-b .daynav .cf-pace .hero-tr .eyebrow .kl-legend .k-mpw .k-cfa #dz-mpw-h .dz-mpw-h .dz-more .sp-cq .st-duo .ck-in .fx-in` i atrybut `data-plan` (D-124; przyciski „Odtwórz” / „Pauza” bez znaków, tekst „52,5 kg × 11”)
(dziennik sesji, D-106: `aria-label` pól „Basen: Dystans, m”, „Kolano: Ból w trakcie (najwyższy), /10”, „Sauna: Koniec sauny (godzina)”, „Notatka do sesji” itd. — wzór „<Sekcja>: <etykieta>, <jednostka>”; nazwy przycisków wyboru = opisy opcji, np. „Kraul”, „25 m”, „minimalny”)
(MPW, D-095: `aria-label` „Blok MPW N do wykonania” (Dziś) i „Blok N do wykonania” (moduł), placeholder „np. KSH…”, przycisk „Eksport CSV”
(plik `error-log-mpw.csv`), teksty „Start planu: …”, „Nauka MPW”, „Symulacja egzaminu MPW”, „Zaległe bloki MPW”, „MPW: N bloki”, „Bloki MPW”, „Plan MPW”)
(Pielęgnacja, D-094: identyfikatory `pg-rano`, `pg-p-<id>`, slot `slot.2015n` (niedziela), przyciski „Zamknij licznik”, „Dodaj krok”, „Usuń krok”,
„Eksport planu (.json)”, „Edytuj produkt: <nazwa>”, „Edytuj krok: <tekst>”, „W zapasie”, teksty „Brak planu pielęgnacji”, „Pielęgnacja N / M”,
„Plan pielęgnacji: N kroków, M produktów”, „Plan pielęgnacji (2027-pielegnacja.json)”)
(Etapy 1–3 audytu: przyciski „Sprawdź”, „Dodaj do zapasów”, „Zapisz pozycję”, „Zapisz zmiany”, „Edytuj <nazwa>”, „Pobierz plik .ics”,
„Przywróć ten stan”, linki „Tydzień”, „Następny dzień” (Meal Prep), `aria-label` „Recall 22:00 …”, teksty „Minione punkty”, „Wymaga uwagi”)
(plan D-086/D-087: identyfikatory slotów `slot.1213`, `slot.1220`, `slot.1313`, `slot.1213z` (sobota), `slot.1815`, `slot.2015` i tytuły „Przerwa kognitywna”, „Przerwa na lunch”, „Zakupy”, „CFA blok A…I”)
(chmura, Etap 2: etykiety pól „Project URL”, „Publishable Key”, „E-mail konta”, „Hasło konta”, „Hasło szyfrowania”, „Powtórz hasło
szyfrowania”, przyciski „Zapisz konfigurację”, „Zaloguj”, „Odblokuj”, „Ustaw hasło szyfrowania”, „Synchronizuj teraz”, „Wyloguj”,
„Odłącz to urządzenie”, „Synchronizuj automatycznie” i „Automatyczne pobieranie zmian” (`aria-pressed`), „Zamknij komunikat synchronizacji”, link „Przejdź do Dane”,
pole `name=email`, pole wyszukiwania `.rk-search input`, klucze `meta` `cloud.keys`, komunikaty „Konfiguracja zapisana”, „Zalogowano”,
„Synchronizacja zakończona”, „Pobrane z chmury: N”, „wysłane: N”, „Brak połączenia”, „Nieprawidłowe hasło szyfrowania”)
(od Fazy 5.0 także: atrybut `data-meal`, identyfikatory `mp-ph-N`, tekst „Przejdź do karty”; od Fazy 5: identyfikatory `ex-<id>`,
przyciski „Rozpocznij trening”, „Zakończ trening”, „+30 s”, „Pomiń przerwę”, „Dodaj wpis”, „pośpiech: 1”, „Wszystkie: N”, linki
„Przejdź do ćwiczenia”, „Następny dzień”, teksty „Zaległe: N bloków”, „Plan do wczoraj”, „Sesja ukończona”, „Następny: blok A”).
Testy używają też: ról i nazw przycisków (np. „Wyślij do iCloud”, „Nowa wersja — odśwież”, „Motyw: Jasny”, „Zwiń panel”,
„↩ Cofnij”, „+ opakowanie”), atrybutów `aria-pressed`, `aria-current`, `data-theme`, `meta[name=app-version]`, tekstów
komunikatów (np. „Zaimportowano”, „Niepełne przetwarzanie”, „STARSZY”), placeholderów pól (`kg`, `powt.`, `RIR`).
Zmiana któregokolwiek z nich = aktualizacja testu w tym samym kroku.

## 5. Czego testy automatyczne NIE obejmują (weryfikacja ręczna)
Środowisko nie ma WebKit — Safari nie było testowane automatycznie. Na urządzeniach sprawdza użytkownik:

**iPhone — Safari (karta) i aplikacja z ekranu początkowego (PWA) — osobno, bo mają osobne bazy:**
1. Moduł Dane → „Wersja aplikacji” taka sama jak na komputerze; „Uruchomiono jako” poprawne dla Safari / PWA.
2. Motyw: domyślnie ciemny; przełączenie na jasny i systemowy (strona „Więcej” → Wygląd) zapamiętane po zamknięciu aplikacji.
3. Dolny pasek: Dziś, Dieta, Trening, CFA, Więcej; nie zasłania treści; margines nad wskaźnikiem Home.
4. Pole tekstowe z klawiaturą (np. Zapasy → „Stan”, Trening → kg): pasek dolny chowa się, po zamknięciu klawiatury wraca na miejsce.
5. Okna (Zapasy → Zakupy / Historia / Kopia; Trening → „Technika i mięśnie”): otwierają się jako arkusz od dołu, przewijają, zamykają.
6. Dashboard „Dziś”: karta „Teraz”, 4 kafle, karty boczne, plan dnia — czytelne, brak poziomego przewijania.
7. Font Inter widoczny także offline (tryb samolotowy, PWA).
   PWA: ekran startowy ciemny (bez białego błysku); pasek statusu czytelny w motywie ciemnym i jasnym (`status-bar-style: default`, D-067).
   Meal Prep → skróty faz i „Przejdź do karty”: przewijają w obrębie modułu (nie przenoszą na „Dziś”).
   Trening (dzień z treningiem): po odhaczeniu serii pasek przerwy nad dolnym paskiem; przy wygaszonym ekranie i powrocie czas się zgadza;
   przy otwartej klawiaturze (pole kg) pasek przerwy się chowa i wraca. CFA: panel zaległych i nawigacja dni czytelne na 375 px.
8. Synchronizacja: pełna procedura `docs/TEST_IPHONE_SYNC.md` (komputer ↔ Safari ↔ PWA, niezależne zmiany, starszy plik, offline, aktualizacja za zgodą).
9. Synchronizacja w chmurze (Etap 2): kontrola ręczna `docs/SYNC_CHMURA.md` §5.6 — wykonana przez użytkownika (lokalnie i na
   GitHub Pages, 24.09.2026). Synchronizacja automatyczna (D-084): kontrola ręczna §6.5 (Safari i PWA osobno, powrót do aplikacji,
   tryb samolotowy, wpisywanie podczas pobierania) — wykonana przez użytkownika 25.09.2026 (odstępstwo: brak pobierania na
   otwartym Macu → D-085). Automatyczne pobieranie zmian (D-085): kontrola ręczna §7.4 — **jeszcze niewykonana**.
10. Zapasy na MacBooku (1280/1440 px): „Więcej” w pozycji — karta bez zwężenia, nazwa w jednej linii.
11. Plan D-090 (po aktualizacji do nowej wersji, na każdym urządzeniu): „Dziś” 25.09 i 26.09 — „Poza planem”; 27.09 — 9 bloków A–I od 08:00,
   „Bez treningu, 2 × sauna”, 2332 kcal (NT), Faza 0; soboty (np. 03.10) — 12:13 „Zakupy”, bez bloku E. CFA → „Plan”: „409 (46 dni: 41×9 + 5×8)”;
   Suplementacja: „od 2026-09-27 do 2027-03-21”; Dieta: „Faza 0 · od 27.09”. Bloki odhaczone w poprzedniej wersji (1–35) pozostają odhaczone.
12. Audyt — Etapy 0–3 (D-088, D-089), na każdym urządzeniu po aktualizacji: „Dziś” 22.09 — „Poza planem”; 27.09 — dieta NT 2332 kcal (D-090);
   „Wymaga uwagi” i „Tydzień”; minione punkty dnia zwinięte; komunikat po „+ opakowanie” widoczny nad dolnym paskiem; Zapasy —
   wyszukiwanie podczas pisania (klawiatura nie znika), „Do zakupów”, Paragon tekstem; Meal Prep wieczorem — ilości na jutro;
   CFA — odhaczenie recall; Dane — Diagnostyka, ostrzeżenia, plik `.ics` → Kalendarz („Dodaj wszystkie”, alarmy). MacBook:
   ⌘K, „/”, ← →, g + litera, „?”. Safari (karta i PWA) — brak błędów CSP, chmura działa. **Do wykonania przez użytkownika.**

13. **System 2.0 (D-110)** — na iPhonie (Safari i PWA osobno): pływający pasek dolny nad wskaźnikiem Home (nie zasłania ostatniej
   treści, chowa się przy klawiaturze i wraca), pasek tytułu po przewinięciu (tytuł modułu, w „Dziś” — dnia), arkusze: uchwyt, zamknięcie
   przeciągnięciem w dół, krótkie przeciągnięcie wraca; szkło (rozmycie) paska dolnego, paska tytułu i liczników; „Dziś”: „Teraz” z „zostało
   N min”, oś czasu, pas podsumowań przewijany w poziomie; zmiana modułu otwiera go od góry, „Wstecz” wraca do miejsca; nowa ikona dopiero po
   ponownym dodaniu do ekranu początkowego — **usunięcie aplikacji z ekranu początkowego usuwa jej bazę**: wcześniej synchronizacja w chmurze
   albo eksport pliku (RAPORT_D110 §8); Ustawienia → Dostępność: „Ogranicz ruch” (bez animacji), „Ogranicz przezroczystość”
   i „Zwiększ kontrast” (bez szkła i poświat). **Do wykonania przez użytkownika.**

14. **System 3.0 „Precision” (D-113)** — iPhone (Safari i PWA): **potwierdzone przez użytkownika 1.11.2026**. MacBook (Safari i Chrome) — **do wykonania przez użytkownika**:
   pasek górny (ścieżka, dzień planu, stan synchronizacji, przełącznik motywu), ⌘K z poleceniami (puste pole = lista, „12.11” = przejście do dnia),
   Ustawienia (akcent, gęstość, rozmiar tekstu, sygnał), „Dziś” w dwóch kolumnach z podsumowaniem wieczorem (od 20:00), Zapasy — tryb zakupów
   (odhaczenie na jednym urządzeniu widoczne na drugim po synchronizacji), odhaczanie dawek w Suplementacji i w „Dziś”, podgląd dnia w Kalendarzu,
   postęp nauki względem planu. Sygnał minutnika wymaga włączonego ekranu.

**MacBook (Safari i Chrome):** panel boczny z grupami, zwijanie zapamiętane, przełącznik motywu, dashboard na 1280–1440 px.
D-110: pływający panel boczny, poświata pod kursorem na kartach, zmiana motywu z odsłonięciem kołem (Safari 18+, Chrome), ⌘K u góry ekranu.

Stan: **wszystkie punkty tej sekcji (iPhone Safari i PWA, MacBook, synchronizacja wg `TEST_IPHONE_SYNC.md`) sprawdzone ręcznie
przez użytkownika na wersji opublikowanej `e5c8b50` (Faza 5 zakończona) — działa (potwierdzenie 24.09.2026).**
(`TEST_IPHONE_SYNC.md`) została potwierdzona dla wersji sprzed redesignu.

**D-115:** klasy `.dn-err .dn-err-list .dn-err-msg` (Dane → Dziennik błędów, `run_d115`); testy `run_d115` (`e2e.py`), `tests/e2e/webkit.py` (WebKit), `tests/e2e/budget.py` (budżety), strażnik wizualny `tools/visual/ci.sh` (zadanie CI `wizualny`). `e2e.py` i `a11y.py` można importować (uruchomienie tylko jako skrypt).
