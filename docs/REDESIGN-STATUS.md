# REDESIGN-STATUS — stan po Fazach 3–4, stabilizacji 5.0, Fazie 5 (wszystkie moduły) i Etapach 0–3 audytu — 25.09.2026

> **System 2.0 (D-110, 24.10.2026):** nowy wygląd całej aplikacji — `docs/RAPORT_D110.md`, specyfikacja `REDESIGN-SPEC.md` (§1, §2, §4, §5).
> **System 3.0 „Precision” (D-113, 31.10.2026):** kolejny wygląd — `docs/RAPORT_D113.md`, decyzja w `REDESIGN-DECISIONS.md` §C13 (warstwa `precision.css`, paleta grafitowa, Inter Display, akcent do wyboru, pasek górny, Ustawienia, wykresy z danych). Dotyczy w pełni „Dziś”, „Zapasów”, Suplementacji, Kalendarza, planu nauki i Tygodnia; w Meal Prep, Pielęgnacji, Rekompozycji i Dane — wspólna warstwa bez przebudowy układu.
> **System 4.0 „Instrument” (D-114, 18.11.2026 — etap 1):** fundament (warstwy kaskady `legacy` / `instrument`, tokeny w OKLCH, skale, OLED) i prototyp „Dziś” (tarcza dnia, pigułka „na żywo”, gesty, ruch) oraz trybu skupienia Treningu — `docs/RAPORT_D114.md`, §C14 w `REDESIGN-DECISIONS.md`. Prototyp zaakceptowany 18.11; etap 2 (wszystkie moduły, tryby skupienia Nauki i gotowania, gesty na listach, wykresy z odczytem, własny pasek dolny) wykonany — opublikowany na `main` 18.11.2026.
> **Kierunek „Horyzont” (D-124, 22.12.2026):** przyjęty przez użytkownika; etap 0 (dwanaście poprawek spójności obecnego wyglądu) — wykonany, `docs/RAPORT_D124.md`. **Etap 1 (D-125, 22.12.2026)** — kolory, krój pisma, niebo i przełącznik stylu obok obecnego wyglądu, `docs/RAPORT_D125.md`, §C17 w `REDESIGN-DECISIONS.md`. **Etap 2 (D-126, 22.12.2026)** — „Dziś” i dolny pasek w „Horyzoncie”, `docs/RAPORT_D126.md`, §C18; etap 3, część Nauka (D-128) — `docs/RAPORT_D128.md`, §C20. **Etapy 3–5 wykonane 23.12.2026 (D-129, D-130, D-131):** każdy ekran ma układ „Horyzontu” — `docs/RAPORT_D129.md`, `RAPORT_D130.md`, `RAPORT_D131.md`, §C21; na gałęzi roboczej, publikacja czeka na polecenie. Etapy 0–2 opublikowane na `main` 22.12.2026 (`445b605`). **D-127 (22.12.2026):** „Horyzont” jest stylem domyślnym, wcześniejszy wygląd nazywa się „Poprzedni”, `docs/RAPORT_D127.md`, §C19.
> **Stan (1.11.2026):** D-113 opublikowany na `main` (`8074976`, 31.10.2026), działanie na iPhonie potwierdzone; `main` = gałąź `claude/eager-newton-j2309e`. Aktualny stan, zasady i otwarte sprawy: `docs/PRZEKAZANIE.md` §4.
> Poniższe zapisy o commitach (`69d5d94`, `b65b9fa`, `4e68589`) są historyczne.

Wersja kodu: `package.json` 0.2.0; numer builda generowany z treści (`<meta name="app-version">`, widoczny w module Dane).
**Stan repozytorium i wdrożenia (sprawdzone 24.09.2026):** `origin/main` = `69d5d94` (Etap 6) i to ten commit jest ostatnią publikacją
na GitHub Pages (workflow „Publikacja 2027”, przebieg 3). **Na `main` nie ma naprawy synchronizacji** (D-056–D-058) — naprawa i Fazy 3–4
są w jednym commicie `b65b9fa` na gałęzi `redesign-faza4`; Faza 5.0 — zmiany robocze na tej samej gałęzi (bez commita).
Wcześniejszy zapis „użytkownik potwierdził działanie wersji z naprawą synchronizacji” nie ma pokrycia w historii git ani w publikacjach
Pages — prawdopodobnie test lokalny. Użytkownik zatwierdził wdrożenie naprawy i redesignu razem (24.09.2026).
**Stan 25.09.2026:** na `main` opublikowane są plan CFA D-086/D-087 (`0c768b1`) i — po zakończeniu regresji — Etapy 0–3 audytu
(D-088 start planu 25.09, poprawki B1–B9, UX U-a…U-i, CSP, diagnostyka, funkcje I1–I5, I7, I11; raport `docs/RAPORT_ETAPY_0_3.md`).
**Wersja opublikowana `4e68589` (Fazy 3–5, wszystkie moduły) sprawdzona ręcznie przez użytkownika na urządzeniach według
`REDESIGN-TESTING.md` §5 — działa (24.09.2026).** Regresja z plikami użytkownika (`SOURCES_DIR`, `PRIVATE_PACK`) — poza repozytorium, nieuruchamiana w środowisku pracy.

## 1. Przebieg (kontekst)
| Etap | Zakres | Raport |
|---|---|---|
| Etapy 0–6 | Budowa aplikacji (dane, rdzeń, 10 modułów) | `docs/RAPORT_*.md`, `docs/RAPORT_KONCOWY.md` |
| Naprawa synchronizacji | Zgodność w przód (D-056), aktualizacja za zgodą (D-057), widoczność wersji/pliku | `docs/RAPORT_NAPRAWA_SYNC.md`, `docs/TEST_IPHONE_SYNC.md` |
| Faza 1–2 redesignu | Audyt UI/UX i plan (poza repozytorium — artefakt rozmowy); założenia zweryfikowane w kodzie przed Fazą 3 | `docs/RAPORT_REDESIGN_F3_F4.md` („Weryfikacja założeń”) |
| **Faza 3** | System projektowy | niżej |
| **Faza 4** | Dashboard „Dziś” | niżej |
| **Faza 5.0** | Stabilizacja Faz 3–4 przed modułami (audyt w kodzie + poprawki + testy) | `docs/RAPORT_REDESIGN_F5_0.md` |
| **Faza 5 (1–2)** | Trening i CFA: system projektowy + rozbudowa funkcji (D-068–D-070) | `docs/RAPORT_REDESIGN_F5_TRENING_CFA.md` |
| **Faza 5 (3–4)** | Dieta i Zapasy jako jeden system; kierunek „premium personal OS” (D-071–D-073) | `docs/RAPORT_REDESIGN_F5_DIETA_ZAPASY.md` |
| **Faza 5 (5–9)** | Meal Prep, Suplementacja, Bezpieczeństwo, Rekompozycja, Dane (D-074–D-077) | `docs/RAPORT_REDESIGN_F5_POZOSTALE.md` |
| Plan CFA D-086 (25.09.2026) | Nowy plan CFA (432 bloki, 48 dni × 9), plan dnia 12:13–13:30 bez spaceru, start planu i Fazy 0 25.09, suplementy czasowe do 25.03.2027 | `docs/RAPORT_PLAN_CFA_D086.md` |
| Plan CFA D-087 (25.09.2026) | Plan CFA v5 (421 bloków), soboty z zakupami 12:13–13:13, wyjątki 25–27.09, Faza 0 od 26.09, suplementy czasowe 25.09–21.03.2027 | `docs/RAPORT_PLAN_CFA_D087.md` |
| Audyt i Etapy 0–3 (25.09.2026) | D-088 (start planu 25.09, 21–24.09 poza planem, dieta 25.09 NT); Etap 1: poprawki B1–B9; Etap 2: UX U-a…U-i, CSP (S1), diagnostyka (I8); Etap 3: I1–I5, I7, I11 (bez I6); Etap 4 wstrzymany | `docs/RAPORT_ETAPY_0_3.md` |
| Plan CFA D-090 (26.09.2026) | Plan CFA v7 (409 bloków, 46 dni 27.09–11.11), start planu i Faza 0 od 27.09, 25–26.09 poza planem, suplementy czasowe 27.09–21.03.2027 | `docs/RAPORT_PLAN_CFA_D090.md` |
| Etap 4: P1, P2 (27.09.2026) | D-092: przyrostowe przeliczanie stanu po zapisie (wynik identyczny z `reduce()`), punktowe odświeżanie w CFA, Treningu i Zapasach; D2, I9, I12 niewdrożone | `docs/RAPORT_P1_P2.md` |
| Plan CFA D-093 (27.09.2026) | Plan CFA v9 (400 bloków, 45 dni 28.09–11.11, 3 mocki, mixed practice 26–27.10); start całego planu 27.09 bez zmian | `docs/RAPORT_PLAN_CFA_D093.md` |
| Moduł Pielęgnacja D-094 (28.09.2026) | Nowy moduł (plan tylko w danych użytkownika, typy `care.def`/`care.done`), integracje, niedziela z basenem w planie dnia | `docs/RAPORT_PIELEGNACJA_D094.md` |
| Plan MPW D-095 (29.09.2026) | Moduł MPW (wspólny kod z CFA), typy `mpw.done`/`mpw.err.*`, zakładka od 12.11, karta w „Dziś”, integracje | `docs/RAPORT_MPW_D095.md` |
| MPW v8, weekendy, tydzień 28.09 — D-096 (29.09.2026) | Plan MPW v8, bloki weekendowe (studia, rozmowa, praca magisterska), święta, przesunięte treningi 28.09–04.10 | `docs/RAPORT_D096.md` |
| **System 2.0 — D-110 (24.10.2026)** | Audyt designu całej aplikacji (112 zrzutów „przed”, 20 problemów) i nowy wygląd: „głębia przez światło” (tło „aurora” w kolorze modułu, krawędź światła kart), szkło tylko na elementach pływających (pływający pasek dolny, panel boczny, pasek tytułu, okna), „Teraz” z odliczaniem, plan dnia jako oś czasu, przewinięcie przy zmianie modułu i „Wstecz”, wejście ekranu, arkusze przeciągane, odsłonięcie motywu, nowa ikona; preferencje ruchu, przezroczystości, kontrastu i wymuszonych kolorów | `docs/RAPORT_D110.md` |

## 2. Wykonane

### Faza 3 — system projektowy
- `src/ui/tokens.css` — jedyne źródło tokenów (kolory obu motywów, typografia, odstępy, promienie, głębia, ruch, układ) + aliasy starych nazw.
- `src/ui/system.css` — warstwa komponentów: podstawy, przyciski, pola, karty, KPI, segmenty, plakietki, komunikaty, tabele,
  okna (arkusz od dołu < 600 px), pasek dolny, „Więcej”, przełącznik motywu, panel boczny; na końcu style dashboardu (`dz-*`).
- Font Inter — `public/fonts/inter-latin.woff2` (26 684 B), `inter-latin-ext.woff2` (5 320 B), licencja `OFL-Inter.txt`.
- Ikony Lucide — `src/ui/icons.js` (40 ikon, ok. 7 KB) generowany przez `tools/icons.mjs`.
- Motyw — `src/ui/prefs.js` + skrypt w `src/index.html`; domyślnie ciemny; przełącznik w panelu i na stronie „Więcej”.
- Nawigacja — `src/modules/registry.js` (grupy, ikony, sekcje telefonu), `src/app.js` (`nav()`, `themeSwitch()`, strona `#/wiecej`,
  chowanie paska przy klawiaturze).
- Build — `tools/build.mjs`: sklejanie `tokens.css + styles.css + system.css`, kopiowanie fontów, fonty jako data URI w `2027.html`, fonty w `SHELL` service workera.
- Usunięte z `styles.css`: stare bloki tokenów, stara nawigacja (`.tabs`, `.side`, `.more-list`), reguły `.sf-risk` z kolorem na sztywno.

### Faza 4 — dashboard „Dziś” (`src/modules/dzis.js`)
Nagłówek z nawigacją po dniach, skróty (jadłospis, suplementacja, trening, bloki CFA), karta „Teraz” z pierścieniem postępu dnia,
4 kafle (Dieta, Trening, CFA, Zapasy), karty boczne (Suplementy — podsumowanie liczbowe, Meal prep, Zapasy, Plan CFA,
Aktywność treningowa 6 tyg.), plan dnia. Wszystko z resolvera i dziennika zdarzeń (`dayData()`, `activityGrid()`).
Funkcje `slotView()`, `currentSlot()`, `cfaBlock()` bez zmian merytorycznych.

### Poprawki w trakcie Faz 3–4
Przełącznik motywu nie mieścił się w panelu; karta „Teraz” jasna w ciemnym motywie; wielkie litery w nazwie miesiąca;
zbyt ciasne kafle obok kolumny bocznej; **karta suplementów dublowała nazwy dawek (sprzeczne z D-041) → podsumowanie liczbowe**.

### Przygotowanie przekazania (ten krok)
- Nowe: `CLAUDE.md`, `docs/REDESIGN-SPEC.md`, `docs/REDESIGN-DECISIONS.md`, `docs/REDESIGN-STATUS.md`, `docs/REDESIGN-TESTING.md`.
- `tests/e2e/e2e.py`, `tests/e2e/sync_update.py`: pominięte bloki raportowane jawnie (`skip()`, „pominiętych bloków: N”) zamiast
  liczenia jako zaliczone; jawne pominięcie bloku pakietu prywatnego.
- `tests/e2e/sync_update.py`: w konfiguracji bez plików użytkownika test kończył się błędem `ValueError` (brak stanu kefiru
  i wyścig z zapisem) — ustawia teraz testowe stany banana i kefiru i czeka na potwierdzenie zapisu. Błąd testu, nie aplikacji.
- Usunięty pusty katalog-artefakt `tools/{extract,verify}`.

### Faza 5.0 — stabilizacja (24.09.2026)
Poprawione (wszystkie potwierdzone w przeglądarce przed poprawką): kontrast odhaczonej serii/bloku CFA w ciemnym motywie (1,6:1 → token
`--on-success`); szary tekst odhaczonego bloku CFA w jasnym motywie; `.tg-law` i akcenty posiłków bez wariantu ciemnego (→ tokeny domen);
utracone kolorowe krawędzie `.meal`, `.daycard`, `.gd-rt/.gd-day`; nieustawiana zmienna `--dc` (ikony „Więcej”) — `h()` używa `setProperty`;
odnośniki `#id` w Meal Prep przenoszące na „Dziś” (D-066); `theme-color`/manifest w kolorach sprzed redesignu (D-067); przyklejona kolumna
„Dziś” ucinana w niskim oknie; przerysowanie widoku przy każdym powrocie na ekran, gdy czeka nowa wersja (ryzyko utraty wpisu); okno
podglądu importu zostające w DOM po Esc; nieaktualny tekst „moduł Zapasy powstanie w Etapie 4”. `system.css` bez literałów kolorów,
promieni i rozmiarów pisma. Testy: dane syntetyczne (D-065 — 296 wcześniej pomijanych kontroli E2E teraz wykonywanych), `tokens.test.mjs` (4 testy),
28 przebiegów stanów w `a11y.py`, 34 nowe kontrole E2E, 2 nowe w `e2e:sync` (blok pominięty w B → wykonywany).

### Faza 5, moduły 1–2 — Trening i CFA (24.09.2026)
- **Trening:** licznik przerwy między seriami (D-068), karta „Następna seria” i podsumowanie ukończonej sesji (D-069), ikony w przyciskach
  czasu treningu i kopiowania serii, kotwice ćwiczeń, wybrany dzień w pasku dni w akcencie, cele dotykowe ≥ 44 px (dotąd 34–40 px:
  kopiowanie serii, „Technika i mięśnie”, plakietki, odtwarzanie ruchu, pole minut, „+ Dodaj serię”), sekcje stylów na tokenach.
- **CFA:** tempo względem planu i zaległe bloki (D-070) w nagłówku, panel zaległych w widoku dnia bieżącego, następny blok dnia,
  filtr „tylko zaległe” w harmonogramie, nawigacja dni jak w „Dziś”, filtr rodzaju błędu i wyszukiwanie w error logu, dzień bieżący
  w kalendarzu w akcencie. **Naprawiony błąd:** drugi wpis error logu z rzędu zapisywał się, ale widok nie odświeżał się (ten sam adres).
- Nagłówki `.hero-tr`/`.hero-cfa` bez dekoracyjnych gradientów (dotyczy też Meal Prep — ta sama klasa).
- Bez nowych typów zdarzeń, bez zmian w synchronizacji i danych źródłowych.

### Faza 5, moduły 5–9 — Meal Prep, Suplementacja, Bezpieczeństwo, Rekompozycja, Dane (24.09.2026)
Zob. `docs/RAPORT_REDESIGN_F5_POZOSTALE.md`. **Faza 5 zakończona** — wszystkie 10 modułów w systemie projektowym. Następnie: Faza 6
(kontrola na urządzeniach, 7 szerokości) i Faza 7 (regresja końcowa), zob. §4.

### Faza 5, moduły 3–4 — Dieta i Zapasy (24.09.2026)
Zob. `docs/RAPORT_REDESIGN_F5_DIETA_ZAPASY.md`. Strona Zapasów na 375 px: ok. 17 000 → 11 700 px wysokości (55 pozycji).
Wszystkie funkcje D-046 (okna, historia, paragon, raport AI, kopia, cofanie, korekty dnia, operacje zbiorcze) zachowane.

## 3. Zmienione pliki w Fazach 3–4
Nowe: `src/ui/tokens.css`, `src/ui/system.css`, `src/ui/icons.js`, `src/ui/prefs.js`, `tools/icons.mjs`,
`public/fonts/inter-latin.woff2`, `public/fonts/inter-latin-ext.woff2`, `public/fonts/OFL-Inter.txt`, `tools/fonts/LICENSE-lucide.txt`,
`docs/RAPORT_REDESIGN_F3_F4.md`.
Zmienione: `src/ui/styles.css`, `src/app.js`, `src/modules/registry.js`, `src/modules/dzis.js`, `src/index.html`,
`tools/build.mjs`, `tests/e2e/e2e.py`, `tests/e2e/a11y.py`, `package.json`, `package-lock.json`, `README.md`, `docs/DECYZJE_2027.md`.
**Bez zmian:** `src/core/**`, `src/data/**`, pozostałe moduły (dziedziczą tokeny i komponenty automatycznie).

## 4. Pozostało

### Faza 5 — pozostałe moduły (kolejność zalecana)
Każdy moduł: przeniesienie literalnych wartości na tokeny, ujednolicenie kart/nagłówków/list z `system.css`, ikony Lucide w
nagłówkach i akcjach, spójny nagłówek modułu (h1 + `.topline`), układ mobile/desktop, zrzuty w obu motywach, pełna regresja.
Stan literalnych wartości w `src/ui/styles.css` (`grep` bez `var(`): po Fazie 5.0 — 0 kolorów, 59 promieni, 156 `font-size`;
**po Trening + CFA — 0 kolorów, 39 promieni, 118 `font-size`**; w sekcjach Trening/CFA/Meal Prep (odsłona 2) zostały wyłącznie
mikro-odstępy < 3 px. Pozostałe moduły — wg tabeli:

| # | Moduł | Plik | Sekcje w `styles.css` do uporządkowania | Uwagi |
|---|---|---|---|---|
| ✅ 1 | Trening | `trening.js`, `movement.js`, `figure.js`, `bodymap.js`, `charts.js` | „Etap 5: Trening…”, „Karty ćwiczeń” (8 promieni, 11 font), „Trening: schemat ruchu…”, „Pasek dni”, „Mapa mięśni” | zachować `.ex, .set, .set-toggle, .set-copy, .ex-tech, .ex-map, .hero-tr, .tm*, .opt-note, .hist-*`; kolejka zapisów serii |
| ✅ 2 | CFA | `cfa.js` | „Etap 5: CFA” (4/6/10) | zachować `.cfa-row, .cal, .cal-d, .log-*, .topic, .form-grid, .filters, .hero-cfa` |
| ✅ 3 | Dieta | `dieta.js` | „Kafel główny diety”, „Karty posiłków” | zachować `.hero, .meal`, atrybut `data-meal`; akcenty posiłków już na tokenach (5.0) |
| ✅ 4 | Zapasy | `zapasy.js` | „Etap 4 (odsłona 2)” (3/18/17) | **zachować wszystkie funkcje D-046** i klasy `.dash, .actions, .counters, .pills, .inv, .inv-item`; okna → arkusz od dołu już działa globalnie |
| ✅ 5 | Meal Prep | `mealprep.js` | „Meal Prep — odświeżona szata”, „odsłona 2” (7/7/12) | zachować `.prep-card, .prep-list, .mp-ring, .mp-next` |
| ✅ 6 | Suplementacja | `suplementy.js` | „Oś czasu suplementacji”, „Etap 3…” | zachować `.dose-list` |
| ✅ 7 | Bezpieczeństwo | `bezpieczenstwo.js` | „Etap 6: Bezpieczeństwo (odsłona 2)” (9/11/18), „Poradnik” | zachować `.sf-card, .safety-table, .gd-rt`; plakietki `.tg-*` już na tokenach (5.0) |
| ✅ 8 | Rekompozycja | `rekompozycja.js` | „Etap 6: Rekompozycja” (7/9/15) | znaczniki `{private:N}` / `.priv-in`, `.priv-miss`, `.rk-sec` bez zmian logiki |
| ✅ 9 | Dane | `dane.js` | „Komunikaty”, `kv` | sekcje synchronizacji i aktualizacji — **tylko wygląd**; teksty rozróżniające kod/dane zostają |

### Faza 6 — responsywność i iOS (wykonana: D-110…D-113)
> Regresja automatyczna 320 / 375 / 390 / 768 / 1024 / 1280 / 1440 / 1920 px (D-113: 1233 renderów, 0 NaN/ujemnych, brak przewijania w poziomie); iPhone — kontrola użytkownika 24.09, 25.10 i 31.10–1.11.2026. MacBook (Safari) — do sprawdzenia przez użytkownika.
Zrzuty i kontrola na 320, 375, 390, 430, 768, 1280, 1440 px (jasny/ciemny); tabele CFA/Rekompozycji na < 600 px
(rozważyć listę kart — **zmiana struktury: najpierw zgoda użytkownika**); ręczna kontrola na iPhonie (`REDESIGN-TESTING.md` §4).

### Faza 7 — regresja końcowa (wykonana w ramach D-113)
> Wyniki: `RAPORT_D113.md` §6 (jednostkowe 266, E2E 1577, a11y 0, Trening 0, sync 23/23, chmura 100/100). Z plikami użytkownika (`SOURCES_DIR`, `PRIVATE_PACK`) — nie uruchamiano (poza repozytorium).
Wszystkie zestawy z `REDESIGN-TESTING.md`, build obu wariantów, cykl eksport → import na czystym profilu, aktualizacja SW
stara → nowa bez utraty danych, testy wizualne na 7 szerokościach.

### Wdrożenie (po zatwierdzeniu przez użytkownika)
Scalenie `redesign-faza4` → `main` wdroży naraz naprawę synchronizacji, Fazy 3–4 i 5.0. Urządzenia działają na kodzie z `main`
(stary service worker bez zgody) — pierwsze przejście nastąpi bez przycisku (tak jak testuje `sync_update.py` D). Kolejność na urządzeniach:
najpierw aktualizacja kodu w każdym miejscu (K, S, P — ta sama „Wersja aplikacji”), potem dopiero import plików (`TEST_IPHONE_SYNC.md`).

## 5. Znane ograniczenia
- ~~Brak skryptu podzbioru fontu~~ — **wykonane (D-111, 25.10.2026):** `python3 tools/fonts.py` (źródło `inter-ui@4.1.1` z npm, suma SHA-256,
  opis i lista znaków przy foncie systemowym w `tools/fonts.json`, strażnik `tests/unit/fonts.test.mjs` — nowy znak w tekstach = uruchom skrypt).
- Brak testów w WebKit/Safari (środowisko bez WebKit) — wszystkie testy automatyczne w Chromium.
- Motyw domyślnie ciemny — **potwierdzone przez użytkownika 24.09.2026**.
- Fontem systemowym wyświetlają się tylko emoji i znaki, których Inter nie ma (51 znaków — lista w `tools/fonts.json`); strzałki, ≤ ≥ ≈ ≠, ✓, ⌘ — Inter (D-111).
- Pasek statusu PWA (`status-bar-style: default`) — zachowanie w motywie ciemnym do sprawdzenia na iPhonie (D-067).
- Konfiguracja testów z plikami użytkownika (A) nie była uruchamiana w Fazie 5.0.
- Referencje Figma (Nucleus OS, OneDay) nie były otwarte — kierunek oparty na zrzutach użytkownika.
- Rysunki `figure.js` / `bodymap.js` są poglądowe (rysunek własny), nie atlasem anatomicznym.
- `npm run verify` i część testów wymagają plików użytkownika spoza repozytorium (zob. `REDESIGN-TESTING.md`).
- Paczka: JS 667 KB (ok. 157 KB gzip, głównie dane planów); `2027.html` 790 KB (pomiar 5.0; wcześniej podawane 683/806 KB z innego builda).
