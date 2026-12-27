# CLAUDE.md — instrukcje dla Claude Code (projekt „2027”)

Osobista aplikacja offline-first (PWA na GitHub Pages + wariant jednoplikowy `2027.html`): plan dnia, dieta, suplementacja, zapasy,
meal prep, trening, nauka (CFA do 11.11.2026, MPW 16.11.2026–20.03.2027), bezpieczeństwo żywności, pielęgnacja, plan rekompozycji.
Jeden użytkownik, urządzenia: MacBook, iPhone (Safari **i** aplikacja z ekranu początkowego — to dwie osobne bazy danych),
przeglądarka na komputerze. Język interfejsu i dokumentacji: **polski**.

**Stan (27.12.2026):** D-114 „Instrument” i D-115 „Fundament jakości” — opublikowane na `main` (18–19.11.2026). **D-116** (studia wg harmonogramu,
plan MPW od 20.11, nowy plan **CFA Level I 2027** — 451 bloków 20.11.2026–12.05.2027, kalendarz do **30.06.2027**) — **opublikowany na `main` 21.11.2026** (`997890f`). **D-117** (egzamin CFA 13.05.2027, bez zjazdu IX, kalendarz do **31.12.2027**) — **opublikowany na `main` 22.11.2026** (`99991ed`). **D-118** (drobne z audytu 10.11: M5–M7, T10, T1) i **D-119** („Instrument+”: przebudowa Suplementacji, Pielęgnacji i Nauki, nowe przyciski odznaczania, tryb rutyny, szacunek tempa — `docs/RAPORT_D119.md`) — **opublikowane na `main` 22.11.2026** (`f177a10`). **D-120** (godziny nauki dopasowane do planu dnia — D1 rozwiązane, symulacje MPW, dni bez treningu, „Praca” w dni robocze 2027 — `docs/RAPORT_D120.md`) — **opublikowany na `main` 23.11.2026** (`29ca7f9`). **D-121** (nowy początek planu: **Dzień zero 23.11.2026**, dni wcześniejsze ukryte, pełna chronologia nauki od 23.11 z nadrabianiem 14–18.12 i 24.12, fazy 24.11 / 07.12 / 11.01, dni bez treningu 12.12 i 24.12, suplementy czasowe do 30.04.2027, dawki prywatne z pliku — `docs/RAPORT_D121.md`) — **opublikowany na `main` 23.11.2026** (`e8005ea`). **D-122** (generator dokumentów do druku `tools/pdf` — PDF + CSV bez dat, wzorzec tygodniowy) — **opublikowany na `main` 18.12.2026** (`efb8bd9`). **D-123** (nowe plany: **CFA 2027** — 396 bloków 19.12.2026–12.05.2027, **MPW** — 394 bloki 20.12.2026–19.03.2027, egzamin MPW **20.03.2027 11:00**; godziny wprost z plików — bez `studyMoves`, skrypt `plan_d123.py`; praca od 01.02.2027; `MPW_PLAN_VERSION` = 2 — stare odhaczenia nie liczą się; szczegóły bloku z częścią osobną i słownikami — `docs/RAPORT_D123.md`) — **opublikowany na `main` 22.12.2026** (`19fa616`); praca dyplomowa: 21.03, 10–18.04 i 05.06 rano, po egzaminie CFA weekendy bez studiów do 15.08 (08:00–15:23) i dni robocze 14.05–13.08 po 3 bloki (`week.thesis`, `thesisBlocks`); obrona pracy dyplomowej 21.06.2027; razem 350 h 41 min (CSV: `tools/export_thesis_csv.mjs`). **D-124** (kierunek wyglądu „Horyzont” przyjęty; etap 0 — dwanaście poprawek spójności: jeden zapis liczb i dat, kolor `--mpw`, ikony zamiast emoji, własne pola wyboru — `docs/RAPORT_D124.md`) — **opublikowany na `main` 22.12.2026** (`19fa616`); bez zmian układu od 20.02 do 20.03.2027. **D-125** (etap 1 „Horyzontu”: drugi styl obok obecnego — kolory, krój „Horyzont Sans”, niebo; przełącznik Ustawienia → Wygląd → Styl — `docs/RAPORT_D125.md`) — **opublikowany na `main` 22.12.2026** (`19fa616`). **D-126** (etap 2 „Horyzontu”: „Dziś” jako linia czasu i dolny pasek z kapsułą, tylko w „Horyzoncie”; poprawka komunikatu „Cofnij” w obu wyglądach — `docs/RAPORT_D126.md`) — **opublikowany na `main` 22.12.2026** (`19fa616`). **D-127** („Horyzont” stylem **domyślnym**, wcześniejszy wygląd do wyboru jako „Poprzedni”; instrukcja etapów 3–5 z prototypem w repozytorium — `docs/RAPORT_D127.md`) — **opublikowany na `main` 23.12.2026** (`93ee70c`). **D-128** (etap 3 „Horyzontu”, wznowiony przez użytkownika 23.12.2026: **Nauka i skupienie nauki** — nagłówek z panoramą planu, Zaległe, praca dyplomowa `#/mpw?v=praca`, „Realizacja, 14 dni” — `docs/RAPORT_D128.md`) — **opublikowany na `main` 23.12.2026** (`93ee70c`). **D-129** (etap 3 dokończony i grupa Dieta: Trening, Zapasy, tryby skupienia, Meal prep, Dieta, Suplementacja — `docs/RAPORT_D129.md`), **D-130** (etap 4: Tydzień, Rok, widok na stojak `#/stojak`, znaki modułów, ruch — `docs/RAPORT_D130.md`) i **D-131** (etap 5: Kalendarz, Pielęgnacja, Więcej, Ustawienia, Bezpieczeństwo, Rekompozycja, Dane — `docs/RAPORT_D131.md`) — **opublikowane na `main` 23.12.2026**. Każdy ekran ma już układ „Horyzontu”; do decyzji użytkownika: czy styl „Poprzedni” może zniknąć (`docs/HORYZONT.md` §14). **D-132** (24.12.2026: plany **CFA i MPW w wersji 5** — CFA 374 bloki 25.12.2026–12.05.2027 z mockami 18.04, 01.05 i 08.05, MPW 393 bloki 24.12.2026–19.03.2027, skrypt `plan_d132.py`, `CFA_PLAN_VERSION` = 18, `MPW_PLAN_VERSION` = 3; moduł **Praca dyplomowa** `#/praca` w menu, Bezpieczeństwo żywności poza panelem bocznym — `docs/RAPORT_D132.md`) — **opublikowany na `main` 24.12.2026** (`f777b74`). **D-133** (25.12.2026: plany w wersji 7 — poprawione strony aktów i wskazówki, układ bloków i wersje planów bez zmian, odhaczenia zostają; skrypt `plan_d133.py` — `docs/RAPORT_D133.md`) — **opublikowany na `main` 25.12.2026** (`54e20e2`). **D-134** (25.12.2026: **Poranek** — waga, ciśnienie, sen, obwody; **Sprawy i zegary planu**; **Przypomnienia** — .ics i Skrót na iPhonie; zapis tylko przez `setting` — `docs/RAPORT_D134.md`) — **opublikowany na `main` 25.12.2026** (`1cbac73`). **D-135** (25.12.2026: ochrona danych — 49 fragmentów Rekompozycji w pakiecie prywatnym, import uzupełnienia pakietu, akcje GitHub przypięte do commitów — `docs/RAPORT_D135.md`) — **opublikowany na `main` 25.12.2026** (`78c0874`). **D-136** (27.12.2026: **plany CFA i MPW w wersji 9** — od 27.12, `CFA_PLAN_VERSION` = 19, `MPW_PLAN_VERSION` = 4; **plan pisania** pracy magisterskiej i dyplomowej — 362 bloki do 15.08.2027, terminy 15.02, 07.06, 31.08, zastępuje plan z D-123; zjazd III odwołany, 23–24.01 wyjazd; skrypt `plan_d136.py` — `docs/RAPORT_D136.md`) — **opublikowany na `main` 27.12.2026** (`d98f053`, wyjazd 23–24.01: `a7fd69f`). **D-137** (27.12.2026: godzina przypomnienia w kroku pielęgnacji, plik .ics bez treści kroku — `docs/RAPORT_D137.md`) i **D-138** (godziny pielęgnacji od 28.12: 07:52 i mycie od 20:25, `careHours` — `docs/RAPORT_D138.md`) i **D-139** (import planu pielęgnacji zastępuje plan w całości — `docs/RAPORT_D139.md`) — **opublikowane na `main` 27.12.2026** (`d84fd73`). Do decyzji także nowe typy danych (pominięte dawki, powtórki error logu, data ważności produktów).
**Otwarte decyzje użytkownika:** (D1 — rozwiązane w D-120);
z D-116/D-117 (`docs/RAPORT_D116.md` §3, `RAPORT_D117.md`): święta po 28.03.2027 (do końca roku — bez wyjątków); dzień obrony — rozstrzygnięty (21.06.2027, D-123).
Decyzje nie-designowe audytu „baza na dekadę” (`docs/RAPORT_AUDYT_2026-11-10.md` §11) — czekają na użytkownika.

**Czytaj w razie potrzeby (nie wczytuj wszystkiego na start):**
- `docs/PRZEKAZANIE.md` — stan, zasady współpracy, niedokończone zadania, pliki spoza repozytorium (**najpierw**, przy większej pracy);
- **`docs/HORYZONT.md`** — przebudowa wyglądu „Horyzont”: decyzje użytkownika, zasady, opis każdego ekranu etapów 3–5, prototyp (`docs/horyzont/prototyp`) i zrzuty wzorcowe (`docs/horyzont/wzory`) — **obowiązkowo przed każdą zmianą wyglądu**;
- `docs/HISTORIA_STANU.md` — streszczenia decyzji D-086…D-139 z regułami technicznymi (daty i wersje planów, warianty dnia, moduły) —
  **przed zmianą w danym obszarze przeczytaj jego wpis**; pełny rejestr: `docs/DECYZJE_2027.md` (D-001…D-139) i raporty `docs/RAPORT_D0xx.md`;
- `docs/PULAPKI.md` — tabela pułapek, które już wystąpiły (część pilnują teraz linter i testy) — **przed zmianą UI, testów lub buildu**;
- wygląd: `docs/REDESIGN-STATUS.md` → `REDESIGN-SPEC.md` → `REDESIGN-DECISIONS.md` → `REDESIGN-TESTING.md` (klasy używane przez testy).

## 0. Reguły, które obowiązują zawsze (skrót z historii decyzji — szczegóły w `docs/HISTORIA_STANU.md`)

- **Plan dnia i daty:** typ dnia, dieta, trening, wyjątki dat — zawsze przez `dayPlan(date)` / `resolveDay(date)` z `resolver.js`
  (nigdy `SRC.week.days[…]`); dni poza planem (`inPlan`, `PLAN_START` = Dzień zero 23.11.2026 — D-121, `PLAN_END` = 31.12.2027, D-117) — bez planu, treningu, dawek, bloków, ukryte w historii modułów;
  zdarzeń z tych dni nie usuwaj i nie filtruj w `reduce()` ani w synchronizacji. **Godziny bloków nauki — z plików planów (D-123: litera = slot godzinowy; obecne plany: skrypt `plan_d136.py`; `week.studyMoves` opcjonalne, obecnie brak); blok w slocie wg godziny; reguły dnia rozpoznają bloki po godzinie, nie po literze.** Bloki weekendowe — `dayBlocks(date)`; pisanie prac — tylko `week.thesis` przez `thesisBlocks`/`thesisInfo` (D-136, bez tematów prac w repozytorium); najbliższe zakupy —
  `nextShopping()`; zmiany godzin planu dnia — jako skrypt decyzji w `tools/extract/day_plan_dXXX.py` (źródeł użytkownika nie ma w repozytorium).
- **Nauka:** widok wspólny CFA i MPW w `src/modules/study.js` (konfiguracje `CFA_PLAN`, `MPW_PLAN`); oba plany mogą trwać jednocześnie (D-116 — kolejność slotów w `resolveDay`); liczba bloków nigdy na sztywno
  (`CFA_BLOCKS`, `MPW_BLOCKS` w `validate.js`); `cfa.done` i `mpw.done` z polem `plan` (`CFA_PLAN_VERSION`, `MPW_PLAN_VERSION` — D-123); pola z listy `DROP` (`plan-split.js`)
  i zadania bloków MPW i CFA tylko przez `planTasks`/`loadPlanTasks` (część osobna rozpakowywana `unpackPart` — słowniki `files`, `texts`); co czytać w bloku — wyłącznie przez `readBlock`/`shortRead`/`readMaterial` (D-132). Nawigacja zawsze przez `modulesOn(today)` / `tabModules()`.
- **Zapisy:** `ctx.store.record(type, data)` (typ z `EventType` — `src/core/types.d.ts`), zbiorcze `store.recordMany()`; **nowe ustawienia
  i odhaczenia wyłącznie przez `setting`** (`src/core/calc/checks.js`: `supp.dose:…`, `zapasy.shop:…`, `cfa.recall:…`, D-134: `body.*`, `sprawa:*`, `zegar:*` — tylko przez `calc/body.js` i `calc/matters.js`, w testach wartości umowne); Zapasy — operacje przez
  `manyOp` (stos „Cofnij”). Przycisk odhaczenia zawsze `checkBtn`/`checkInput` (`src/ui/check.js`, D-119); okna zawsze `sheet()` z `components.js`; komunikaty po akcji `ctx.flash()`; przerysowanie w tle `softRender()`.
- **Zapis liczb, dat i znaków (D-124):** zawsze wspólne funkcje — `ui/text.js` (`ratio` „4 / 6”, `macroText`, `kgReps`, `parts` — bez łamania dat i makroskładników,
  `plain`/`rich` dla tekstów źródłowych), `pct`/`fmt`/`plural` z `dom.js`, `headDate`/`listDate`/`spanDate` z `dates.js`; w interfejsie bez emoji, kropki
  dziesiętnej, „ %” i dat rrrr-mm-dd (pilnuje `run_d124`). Kolor planu nauki: `--mpw` / `--cfa` (`data-domain`, `data-plan`), błękit poza nauką `--blue`.
- **Pielęgnacja (D-094):** plan wyłącznie w danych użytkownika — **nigdy nie dodawaj treści planu (produkty, leki, kroki) do repozytorium,
  testów ani zrzutów**; testy tylko z `fixtures.synthetic_care_plan()`. **Dawki prywatne (leki, D-121) — wyłącznie w pliku użytkownika `2027-private-doses` (import w „Dane” → `setting` `supp.private`), nigdy w repozytorium ani testach.** **Imię i nazwisko użytkownika nie mogą pojawić się nigdzie**
  (także w plikach prywatnych).
- **Chmura (D-078…D-085):** adres projektu i Publishable Key użytkownik wpisuje na urządzeniu. **Nigdy nie wpisuj do repozytorium adresu
  projektu, kluczy, haseł ani `service_role`.** Opis i kontrola ręczna: `docs/SYNC_CHMURA.md`.
- **Wygląd (D-110…D-131):** tokeny tylko w `src/ui/tokens.css` (kolory w OKLCH), **nowe reguły tylko w `src/ui/instrument.css`** (warstwa
  `@layer instrument` nad `legacy`), a reguły stylu „Horyzont” tylko w `src/ui/horyzont.css`, `src/ui/horyzont-dzis.css` („Dziś” i pasek, D-126) , `src/ui/horyzont-moduly.css` (wspólne części modułów i Nauka, D-128) i arkuszach obszarów `horyzont-trening/dieta/czas/system/wiedza/dane.css` (D-129–D-131; warstwa nad `instrument`, zawsze pod `data-look="horyzont"`; nazwa klasy z obszarem ekranu); każdy widok „Horyzontu” nadaje `root.classList.add('is-hz')`;
  **dwa style obok siebie („Horyzont” domyślny, „Poprzedni” do wyboru — D-127) — każdą zmianę wyglądu sprawdź w obu**; przebudowa układu tylko w „Horyzoncie”; bez animacji nieskończonych i kodu w zdarzeniu `scroll`; gesty zawsze z odpowiednikiem przyciskiem;
  wykresy i metryki tylko z prawdziwych danych. Zmiana stylów „bez zmiany wyglądu” — osobna linia `[wygląd bez zmian]` w opisie commitu (strażnik w CI).
- **Pakiet prywatny (D-091):** po zmianie planu zaktualizuj `UPGRADE` w `tools/extract/private_pack_lib.py`.

## 1. Architektura (stan zweryfikowany w kodzie 18.11.2026)

| Warstwa | Pliki | Uwagi |
|---|---|---|
| Wejście, router, nawigacja | `src/app.js`, `src/index.html` | router na `location.hash` (`#/modul?param=…`), każdy moduł renderuje do `<main>` przy każdej zmianie; strony `#/wiecej` i `#/ustawienia` (poza rejestrem modułów, `PAGES` w `app.js`) oraz pasek górny na komputerze (`topbar()`) generowane w `app.js` |
| Rejestr modułów | `src/modules/registry.js` | `GROUPS` (Dzień/Trening/Dieta/Nauka/System), `MODULES` (id, name, group, icon, domain, tab, `tabFrom`/`tabUntil`, `side: false` — poza panelem bocznym, D-132), `modulesOn(today)` |
| Moduły widoków | `src/modules/*.js` | `dzis, pielegnacja, dieta, suplementy, zapasy, mealprep, trening, cfa, mpw, praca, bezpieczenstwo, rekompozycja, dane` (+ `placeholder.js`; `study.js` — wspólny widok CFA i MPW; „Dziś” w „Horyzoncie”: `dzis_hz*.js`, dane obu wersji: `dzis_data.js` — D-126; Nauka w „Horyzoncie”: `study_hz*.js`, `study_focus_hz.js`, dane obu wersji: `study_data.js` — D-128; pozostałe moduły w „Horyzoncie”: `*_hz*.js`, dane i zapisy obu stylów: `*_data.js`, `zapasy_tools.js`, `trening_parts.js`, `pielegnacja_edit.js`; `stojak_hz.js`, `wiecej_hz.js`, `wiedza*_hz.js` — D-129–D-131) |
| UI — helpery | `src/ui/dom.js`, `src/ui/text.js` (zapis liczb i tekstów źródłowych — D-124), `src/ui/patch.js` | `h()` (tworzenie DOM **bez innerHTML**), `add()` (dołączanie z pominięciem null/false/undefined), `clear`, `fmt`, `plural`; `region()`/`swap()`/`holdFocus()` — punktowe odświeżanie z zachowaniem fokusu (P2) |
| UI — komponenty | `src/ui/components.js`, `icons.js`, `prefs.js`, `charts.js`, `signal.js`, `settings.js`, `search.js`, `bodymap.js`, `figure.js`, `movement.js`, D-114: `dial.js`, `live.js`, `gestures.js`, `motion.js`, `wakelock.js`; D-126 („Horyzont”): `skyline.js` (linia dnia), `gauges.js` (przyrządy), `capsule.js`, `hz.js`; D-128: `hz-head.js` (nagłówek modułu), `hz-chart.js` (wykresy z suwakiem); D-130, D-131: `curtain.js` (przejście między modułami), `settings_hz.js` | `segmented, stat, statGrid, section, macroChips, progressRing, metric, statusBadge, timerChip`; wykresy SVG (`sparkline, areaChart, donut, heatmap, stockAxis` oraz starsze `barChart, lineChart`); ikony Lucide `icon(name,{size,label})`; preferencje per urządzenie (`prefs.js`: motyw, styl, akcent, gęstość, rozmiar tekstu, dźwięk, ekran startowy); sygnał odliczania (`signal.js`); strona Ustawienia (`settings.js`); paleta ⌘K z poleceniami (`search.js`) |
| Style | `@layer legacy` (`src/ui/tokens.css` → `styles.css` → `system.css` → `precision.css`), `@layer instrument` (`src/ui/instrument.css`), `@layer horyzont` (`src/ui/horyzont.css`, `horyzont-dzis.css`, `horyzont-moduly.css`, `horyzont-trening.css`, `horyzont-dieta.css`, `horyzont-czas.css`, `horyzont-system.css`, `horyzont-wiedza.css`, `horyzont-dane.css`, D-125–D-131 — tylko z `data-look="horyzont"`; niebo: `src/ui/sky.js`) | sklejane i minifikowane przez `tools/build.mjs` (D-113, warstwy D-114). **Tokeny tylko w `tokens.css`; nowe reguły tylko w `instrument.css`** (styl „Horyzont” — w `horyzont.css`) |
| Dane źródłowe | `src/data/*.json` | generowane skryptami `tools/extract/*` z plików źródłowych użytkownika (NIE w repozytorium); traktuj jako tylko do odczytu |
| Rdzeń | `src/core/` | `resolver.js` (data → plan dnia), `calc/*` (zużycie, zapasy, dieta, suplementy, trening), `storage/*` (dziennik zdarzeń), `sync/bundle.js` (plik), `sync/crypto.js, cloud-api.js, cloud.js, cloud-local.js, cloud-auto.js` (chmura), `migrate/*`, `dates.js`, `ids.js` (HLC), `hash.js`, `errlog.js` (dziennik błędów, D-115), `types.d.ts` (typy zdarzeń i kontekstu modułu), `data-split.js` + `module-data.js` (dane widoków doładowywane — D-118: pełne dane Rekompozycji i Bezpieczeństwa tylko przez `loadModuleData`) |
| Build | `tools/build.mjs` | esbuild → `dist/web/` (index + `app.<hash>.js/css` + `fonts/` + `sw.js` + manifest + `splash/` — obrazy startowe iOS z `tools/splash.py` + pliki `plan-*`/`data-*.json`) i `dist/single/2027.html` (wszystko wbudowane) |
| Dokumenty do druku | `tools/pdf/` (`entry.mjs`, `common.mjs`, `doc.css`, `make.py`) | D-122: PDF A4 + CSV z modułów i danych aplikacji, bez dat; `--out` poza repozytorium |
| Ikony | `tools/icons.mjs` → `src/ui/icons.js` | plik wygenerowany i wersjonowany; regeneracja: `node tools/icons.mjs` (wymaga devDependency `lucide-static`) |
| Fonty | `public/fonts/inter-latin*.woff2`, `inter-display.woff2` (D-113), `horyzont-latin*.woff2` (D-125) | podzbiory Inter i Mona Sans pod nazwą „Horyzont Sans” (OFL) ze skryptu `python3 tools/fonts.py` (D-111; opis i znaki przy foncie systemowym — `tools/fonts.json`) |

Stan aplikacji = **dziennik zdarzeń w IndexedDB** (`p2027`, wersja 1; magazyny `events`, `meta`, `quarantine`, `backups`)
przeliczany funkcją `reduce()` w `src/core/storage/store.js` (akumulator `Reducer`: zapis lokalny dokłada zdarzenia przyrostowo, import i synchronizacja — pełne przeliczenie; P1, D-092). Moduły czytają `ctx.store.state` i zapisują przez
`ctx.store.record(type, data)`. Po zapisie zwykle `ctx.rerender()` lub lokalna aktualizacja DOM.

Typy zdarzeń (walidacja w `src/core/storage/validate.js`, `SCHEMA = 1`):
`inv.count, inv.dayshift, inv.move, cat.upsert, cat.delete, cfa.done, cfa.err.put, cfa.err.del, train.set, setting,
train.session, train.detail, prep.step, prep.test, private.pack, archive, care.def, care.done, mpw.done, mpw.err.put, mpw.err.del` (`care.*` — D-094, `mpw.*` — D-095, `train.detail` — D-106).

## 2. Komendy

```bash
npm ci                    # zależności (esbuild, axe-core, lucide-static, eslint, typescript)
npm run build             # dist/web + dist/single/2027.html (wymagane przed testami w przeglądarce)
npm run lint              # ESLint: zalecane reguły + pułapki projektu (eslint.config.js)
npm run typecheck         # tsc --noEmit nad src/ (JSDoc, src/core/types.d.ts, src/globals.d.ts)
npm test                  # testy jednostkowe (node --test)
npm run e2e               # Python + Playwright + Chromium, obie wersje buildu, 390 i 1280 px
npm run e2e:webkit        # WebKit (Safari): iPhone 390 px i Mac 1280 px, oba warianty, axe (wymaga `playwright install --with-deps webkit`)
npm run e2e:moduly        # te same kontrole modułów w stylu „Horyzont” (D-127); zmienna LOOK=instrument|moduly|horyzont — tests/e2e/look.py
npm run e2e:sync          # synchronizacja między 2 profilami + aktualizacja kodu za zgodą (kilka razy przebudowuje dist/)
npm run e2e:cloud         # synchronizacja w chmurze (lokalny fałszywy serwer Supabase; sam buduje wariant BUILD_LOCAL_API=1 i przywraca zwykły)
npm run e2e:trening       # arkusze treningu (D-105) i dziennik sesji (D-106)
npm run e2e:poranek       # Poranek, Pomiary, Sprawy, kalendarz i Skrót (D-134), oba style
npm run a11y              # axe-core WCAG 2.1 A/AA: widoki i stany × 390/1280 px × jasny/ciemny + przewijanie w poziomie
npm run e2e:horyzont      # styl „Horyzont” (D-125): przełącznik, niebo, kontrast z pikseli, mieszczenie się tekstów (numpy, pillow); „Dziś” i pasek (D-126): horyzont_dzis.py [część]; Nauka (D-128): horyzont_moduly.py [część]; pozostałe ekrany (D-129–D-131): horyzont_trening/zapasy/dieta/czas/system.py [część], wygląd każdego: horyzont_ekrany.py [moduł] [rozmiary|jezyk|kontrast]; ENGINE=webkit — w silniku Safari; python3 tests/e2e/a11y.py horyzont 390 dark — część a11y
node docs/horyzont/prototyp/build.mjs   # prototyp „Horyzontu” do dist/prototyp (po npm run build — ten czyści dist/); zrzuty wzorcowe: docs/horyzont/prototyp/zrzuty.py
npm run budget            # budżety wydajności: rozmiar pakietu, start przy 50 tys. zdarzeń, węzły DOM, czas reakcji (tests/e2e/budget.py)
python3 tools/visual/snap.py <katalog> && python3 tools/visual/compare.py <przed> <po> [różnice]   # strażnik wizualny (w CI: tools/visual/ci.sh)
python3 tools/fonts.py    # podzbiór fontu Inter — po dodaniu nowych znaków do tekstów
node tools/verify/plan_check.mjs && node tools/verify/day_check.mjs && python3 tests/e2e/cfa_smoke.py   # spójność planu dnia i nauki (D-120: ciągłość doby, bloki, kolacja)
npm run pdf -- --out <katalog poza repo> [--care plik] [--doses plik] [--private plik] [dokumenty…]   # dokumenty PDF + CSV bez dat (D-122); pliki użytkownika poza repo
npm run pdf:smoke         # test dymny generatora dokumentów (dane syntetyczne)
npm run verify            # weryfikacja danych ze źródłami — WYMAGA SOURCES_DIR (pliki użytkownika), bez nich nie działa
```
Zmienne opcjonalne: `SOURCES_DIR` (pliki źródłowe użytkownika), `PRIVATE_PACK` (`2027-prywatne.json`). **Nie masz ich w repozytorium.**
Bez nich testy używają **danych syntetycznych** z `tests/e2e/fixtures.py` (D-065). Nigdy nie próbuj odtwarzać ani wymyślać plików
użytkownika; nie dopisuj do fixtures wartości „podobnych do prawdziwych” — wyłącznie wzór z katalogu i teksty zastępcze.
W testach: jawne daty i zegar Playwright (`page.clock.install`), „dziś” w strefie Europe/Warsaw.
Workflow GitHub: `.github/workflows/testy.yml` („Testy 2027” — zadania `testy` (lint, typy, jednostkowe, plan, budowa, E2E, a11y,
Trening, sync, chmura, budżety, dokumenty PDF), `horyzont`, `webkit`, `webkit-horyzont`, `wizualny`; push poza `main` i PR) oraz `pages.yml` (push do `main`: „Testy 2027” → budowa →
publikacja `dist/web`; błąd testów zatrzymuje publikację). Testy na `ubuntu-24.04` (Playwright 1.56 nie obsługuje 26.04).

## 3. ZASADY BEZWZGLĘDNE (nie naruszaj bez wyraźnej zgody użytkownika)

1. **Dane i model danych:** nie zmieniaj typów zdarzeń, kluczy, nazwy bazy (`p2027`), wersji IndexedDB, struktury
   magazynów ani `reduce()` w sposób zmieniający wynik dla istniejących danych.
2. **Synchronizacja:** format `2027-sync.json` bez zmian (pola `format, schema, exportedAt, device, count, sha256, events`;
   deduplikacja po `id`; import idempotentny). Synchronizacja **plikiem** jest ręczna (D-033). Synchronizacja **w chmurze**
   jest automatyczna wyłącznie według D-084 (wyzwalacze, odliczanie, limity, przełącznik per urządzenie, jedna runda naraz)
   i D-085 (lekkie sprawdzanie zmian: 30 s komputer / 60 s telefon / 5 min bezczynność, `focus` ≤ 1/10 s, osobny przełącznik)
   plus przycisk „Synchronizuj teraz”; nie dodawaj innych wyzwalaczy ani krótszych interwałów bez zgody użytkownika.
   Bez Realtime/WebSocketu/SDK — wyłącznie REST.
   Chmura: tylko zaszyfrowane zdarzenia, wiersze niezmienne, klucze sekretne odrzucane (D-078…D-082).
   Aktualizacja kodu (service worker) to **inna** sprawa niż synchronizacja danych (D-057).
3. **Zgodność w przód (D-056):** zdarzeń o poprawnej kopercie i nieznanym typie nie wolno usuwać ani przenosić do
   kwarantanny; pomijane w obliczeniach, raportowane banerem „Niepełne przetwarzanie”.
4. **Aktualizacja kodu tylko za zgodą (D-057):** żadnego automatycznego `location.reload()`; przycisk „Nowa wersja — odśwież”.
   Nie zmieniaj logiki `sw.js` generowanej w `tools/build.mjs` bez uruchomienia `npm run e2e:sync`.
5. **Prywatność (D-035, D-045, D-051):** żadnych danych medycznych/osobowych użytkownika w repozytorium, testach,
   zrzutach, przykładach ani commitach. Pliki `*prywatne*.json`, `zapasy_kopia_*.json`, `2027-sync*.json` są w `.gitignore`.
6. **Treść merytoryczna:** nie zmieniaj wartości w `src/data/*.json`, dawek, gramatur, godzin ani tekstów źródłowych.
   Suplementy wyłącznie z SUPLEMENTACJI (D-001); **w zakładce „Dziś” nazwy dawek tylko w planie dnia — bez dublowania
   (D-041, D-064)**. Nie twórz metryk ani wykresów bez danych (np. „Focus Score”, nastrój, AI insight).
7. **Bez płatnych usług i własnego backendu (D-034); offline-first** — jedyny serwer to opcjonalny projekt Supabase
   użytkownika w planie bezpłatnym (D-078), wyłącznie REST bez SDK; aplikacja musi działać w pełni bez niego. Nowe zasoby
   muszą działać w obu wariantach buildu (w `2027.html` wszystko inline) i trafiać do listy `SHELL` service workera.
8. **Bezpieczeństwo DOM:** nigdy `innerHTML`/`insertAdjacentHTML` z danymi. Budowanie przez `h()`; dołączanie wartości
   warunkowych/tablic przez `add()` (nie `el.append(cond && x)` — wyświetla „false”/„null”/„undefined”).
9. **Nie zmieniaj nazw klas CSS używanych przez testy** (lista w `docs/REDESIGN-TESTING.md`). Zmieniaj ich wygląd.
   Jeśli zmiana struktury jest konieczna — zaktualizuj test w tym samym kroku i opisz to w raporcie.
10. **Nie usuwaj funkcji, zakładek ani testów.** Nie zastępuj działających funkcji makietami.

## 4. Sposób pracy

- Przed większą zmianą: zakres, wpływ na moduły, ryzyko regresji, plan testów. Zmiany w modelu danych, synchronizacji,
  architekturze lub usuwanie funkcji → **zatrzymaj się i zapytaj użytkownika**.
- Po każdej zmianie: `npm run lint && npm run typecheck && npm run build && npm test && npm run e2e && npm run a11y`
  (+ `npm run e2e:sync`, gdy dotykasz `app.js`, `core/`, `build.mjs`; + `npm run e2e:webkit` przy zmianach UI, gestów, przewijania, okien).
- Wygląd sprawdzaj zrzutami Playwright na 375, 390, 1280 i 1440 px, w motywie ciemnym **i** jasnym
  (`localStorage['p2027.theme']` = `dark`/`light`/`system` przed załadowaniem strony).
- Raport po etapie: zmienione pliki, opis zmian (desktop / mobile / komponenty), czy zmieniła się logika, wyniki testów
  (uruchomione / zaliczone / niezaliczone / pominięte), build, ograniczenia. Nie deklaruj działania bez sprawdzenia.
- Nowe istotne decyzje dopisuj do `docs/DECYZJE_2027.md` (kolejny numer D-0xx) i `docs/REDESIGN-DECISIONS.md`.

## 5. Pułapki

Pełna tabela: `docs/PULAPKI.md` (kilkadziesiąt pozycji — każda kosztowała już błąd). Najczęstsze: dołączanie warunkowe tylko przez `add()`;
stan pochodny w module z punktowym odświeżaniem w `let` przeliczanych przed odświeżeniem; `reduce()` i `Reducer` — jeden kod
dla obu ścieżek (`reduce-incremental.test.mjs`); w testach czekaj na stan (`wait_js`), nie na czas; elementy w zwiniętym `<details>` —
`state='attached'`; nowy znak w tekstach → `python3 tools/fonts.py`; nadpisując style w `instrument`, zmieniaj `border-color`, nie skrót `border`.
