# REDESIGN-DECISIONS — decyzje obowiązujące przy redesignie

Źródło: `docs/DECYZJE_2027.md` (pełny rejestr D-001…D-077, brzmienie nadrzędne) oraz historia projektu.
Kolumna „Potwierdzenie” mówi, gdzie decyzja jest widoczna w kodzie/testach. Pozycje oznaczone **[do weryfikacji]**
nie mają pełnego potwierdzenia w kodzie lub u użytkownika.

## A. Decyzje merytoryczne, których redesign nie może naruszyć
| ID | Treść (skrót) | Potwierdzenie |
|---|---|---|
| D-001 | SUPLEMENTACJA_2027 jedynym źródłem prawdy o suplementach | `src/data/supplements.json`, `resolver.js` (`dosesFor`) |
| **D-041** | **Zakładka Dziś: suplementy wyłącznie z SUPLEMENTACJI; fragmenty o suplementach w tekstach PLAN_DNIA ukryte — usunięcie dublowania; podpunkty slotów jako lista.** | `day_template.json` (`items[].kind = supp` ukryte), test jednostkowy „żaden widoczny podpunkt slotu nie powtarza suplementów”, E2E „chondroityna tylko 2 razy (07:00 i 21:00)” |
| D-064 | Dashboard „Dziś” wyłącznie z istniejących danych; suplementy na dashboardzie tylko jako podsumowanie liczbowe — nazwy dawek wyłącznie w planie dnia (zgodnie z D-041) | `src/modules/dzis.js` (karta „Suplementy”); E2E jw. — **naruszenie wykryte i naprawione w Fazie 4** |
| D-038 | 07:00: „Pomiar wagi i ciśnienia na czczo po toalecie.” | E2E |
| D-039 | Bloki CFA pokazują źródło i strony, np. „Curriculum 2026 Vol 1 (QM), s. 3–13 (11 s.)” | `cfaSourceLine()`, E2E |
| D-040 | Nagłówek dnia: nazwa treningu (UPPER 1 + sauna, LOWER 1 …) | `resolver.js` `sessionLabel`, E2E |
| D-013 | Termos: prosto z patelni; > 63 °C podczas jedzenia | dane Meal Prep / Bezpieczeństwo, testy |
| D-014, D-030 | Tauryna 17:15 codziennie (także czw.); kreatyna 5 g 20:15 | testy jednostkowe suplementów |
| D-017 | Fazy kalendarzowe F0 27.09 (D-090; wcześniej 26.09/25.09/21.09), F1 12.10, F2 16.11.2026 | `phases.json`, testy |
| D-086 | Plan CFA „MASTER SCHEDULE FINAL”: 432 bloki, 48 dni × 9 (25.09–11.11.2026); plan dnia 12:13–12:20 przerwa kognitywna, 12:20 blok E (druga kawa), 13:13–13:30 przerwa na lunch, bez spaceru; bloki F–I 13:30–17:33; suplementy czasowe do 25.03.2027 | `cfa.json`, `day_template.json` (`tools/extract/day_plan_d086.py`), `plan-cfa.test.mjs`, `resolver.test.mjs`, E2E |
| D-087 | Plan CFA v5: 421 bloków (41 × 9, 6 sobót × 8, 25.09 × 4); soboty 12:13–13:13 „Zakupy” (bez bloku E; nie w dniu mocka); wyjątki 25.09 (bez treningu), 26.09 (LOWER 2 kalibracyjny), 27.09 (sauna, dieta NT); Faza 0 od 26.09; suplementy czasowe 25.09.2026–21.03.2027 | `cfa.json`, `week.json` (`exceptions`, `variant`), `day_template.json` (`variants`), `resolver.js` (`dayPlan`, `templateFor`), `plan-cfa.test.mjs`, E2E |
| D-088 | Start planu 25.09.2026: dni 21–24.09 poza planem (w „Dziś” panel „Poza planem”, bez treningu, dawek, bloków i zużycia); serie sprzed startu poza statystykami i historią (zdarzenia zostają w dzienniku); dieta 25.09 NT | `phases.json` (`start`), `resolver.js` (`PLAN_START`, `inPlan`), `consumption.js`, `training.js` (`TRAIN_FROM`), `.dz-outside`, `.sp-outside`, testy jednostkowe (ciągłość dat), E2E |
| D-089 | Audyt — Etapy 1–3 (bez I6, z I11): B1–B9, U-a…U-i, CSP (S1), Diagnostyka (I8), .ics (I1), Wymaga uwagi (I2), Tydzień (I3), wyszukiwanie (I4), skróty (I5), paragon tekstem (I7), recall jako `setting` `cfa.recall:<data>` (I11) | `components.js` (`sheet`), `app.js` (`#toast`, fokus, skip-link), `store.js` (`recordMany`), `core/ics.js`, `core/search.js`, `core/receipt.js`, `calc/attention.js`, `calc/week.js`, `calc/recall.js`, `calc/diagnostics.js`, `tools/build.mjs` (CSP), testy jednostkowe i E2E (`run_audit_fixes`, `run_etap2`, `run_etap3`) |
| D-090 | Plan CFA v7: 409 bloków (41 × 9, 5 sobót × 8), 46 dni 27.09–11.11; start planu i Faza 0 od 27.09; 25–26.09 poza planem (wyjątki usunięte); suplementy czasowe 27.09.2026–21.03.2027 | `cfa.json`, `phases.json`, `week.json`, `supplements.json`, `rekomp.json` (Faza 0 27.09–11.10), `extract_static.mjs` (strażnik 409), `plan-cfa.test.mjs`, E2E |
| D-091 | Pakiet prywatny: metadane wersji planu, zmiany treści planu w tekstach prywatnych, kontrola znaczników, aktualizacja istniejącego pakietu skryptem | `tools/extract/private_pack_lib.py`, `build_private_pack.py`, `core/private.js` (`packStatus`), Diagnostyka, podgląd importu, `private-pack.test.mjs`, E2E, `docs/PAKIET_PRYWATNY.md` |
| D-092 | Etap 4 audytu: P1 (przyrostowe przeliczanie stanu po zapisie lokalnym, wynik identyczny z `reduce()`) i P2 (punktowe odświeżanie: CFA dzień/harmonogram, Trening seria, Zapasy stan/zakup/korekta); D2, I9, I12 niewdrożone | `store.js` (`Reducer`, `reduceInto`), `ui/patch.js`, `cfa.js`, `trening.js`, `zapasy.js`, `reduce-incremental.test.mjs`, E2E `run_p2`, `docs/RAPORT_P1_P2.md` |
| D-093 | Plan CFA v9: 400 bloków (40 × 9, 5 sobót × 8), 45 dni 28.09–11.11; 3 mocki, mixed practice 26–27.10 (PRACTICE); start całego planu bez zmian (27.09 — dzień planu bez CFA) | `cfa.json`, `extract_static.mjs` (strażnik 400), `verify_all.py`, `plan-cfa.test.mjs`, `resolver.test.mjs`, `cfa-pace.test.mjs`, E2E, a11y, `docs/RAPORT_PLAN_CFA_D093.md` |
| D-094 | Moduł „Pielęgnacja” (plan tylko w danych użytkownika; typy `care.def`, `care.done`; widoki Dzień/Tydzień/Produkty/Plan; integracje Dziś, Wymaga uwagi, Dane, ⌘K) i wariant niedzielny planu dnia „basen” | `calc/care.js`, `modules/pielegnacja.js`, `validate.js`, `store.js`, `bundle.js`, `day_plan_d094.py`, `system.css` (`pg-`), `tokens.css` (`--care`), `care.test.mjs`, E2E `run_care`, a11y, e2e:sync, `docs/RAPORT_PIELEGNACJA_D094.md` |
| D-095 | Moduł „MPW” (plan nauki 17.11.2026–20.03.2027; wspólny widok z CFA — `study.js`; typy `mpw.done`, `mpw.err.*`); zakładka CFA do 11.11, od 12.11 MPW; karta „Nauka MPW” w „Dziś” bez zmian godzin planu dnia; prefiks klas `mw-` / `dz-mpw` |
| D-096 | Plan MPW v8 (P1–P7 w slotach A–G); weekendowe bloki 8:00–15:23 w slotach A–G (`week.blocks`, `dayBlocks()`), soboty zjazdów i dni P1–P7 bez zakupów; święta wolne; wyjątki tygodnia 28.09–03.10; linia weekendu w widoku Tydzień (`.wk-blocks`) i znacznik w nagłówku „Dziś” |
| D-097 | Czwartki: warianty „czwartek”/„czwartek_st” (sauna + zakupy, od 07.01 zakupy 15:30 i MPW +30 min), soboty bez zakupów; plan CFA v12; Dzień zero 29.09 (`.dz-zero`), koniec planu 28.03; nowy wygląd „Wymaga uwagi” (`.dz-at-item`, `.dz-attn-empty`); moduł Kalendarz (`kl-`); cykl w Pielęgnacji |
| D-018, D-036 | Warianty dnia; dzień mocka — slot F „Wolne”, slot E kontynuacja sesji 2 (D-086) | resolver, E2E |
| D-020, D-021, D-022 | Nazwy i porcje kanoniczne; obiad codziennie | dane, `verify_all.py` |
| D-027 | Stan zapasów = kopia z 22.09.2026, odliczanie od 23.09.2026 (**od D-088: od 25.09.2026**) | test jednostkowy migracji (wymaga SOURCES_DIR) |
| D-046 | Zapasy odtwarzają funkcje pierwotnego ZAPASY_DIETA.html (klasyfikacja wg terminu przydatności 1:1, okna, historia, kopia, paragon, raport AI) | `zapasy.js`, E2E; **w Fazie 5 nie usuwać żadnego z okien/przycisków** |
| D-047, D-052 | Mapy mięśni (free-exercise-db) i animowana postać — rysunki własne, poglądowe | `bodymap.js`, `figure.js`, `muscles.json` |
| D-048 | CFA: postęp i error log w dzienniku; CSV v3 | `cfa.js`, E2E |

## B. Dane, prywatność, synchronizacja (nienaruszalne)
| ID | Treść | Potwierdzenie |
|---|---|---|
| D-008, D-026 | Jeden trwały, walidowany dziennik zdarzeń; kod modułowy; plik jednoplikowy tylko jako wynik budowy | `src/core/storage/*`, `tools/build.mjs` |
| D-033 | Synchronizacja **ręczna** przez plik `2027-sync.json` w iCloud Drive (eksport/import w module Dane), scalanie HLC/LWW | `sync/bundle.js`, `npm run e2e:sync` |
| D-034 | Zero płatnych usług i backendu; hosting GitHub Pages | brak zależności runtime |
| D-035, D-045, D-051 | Dane medyczne/osobowe tylko w pakiecie prywatnym (`2027-prywatne.json`), nigdy w repozytorium; w danych publicznych znaczniki `{private:N}` | `.gitignore`, `rekomp.json`, `mealprep.json` |
| D-056 | Zgodność w przód: zdarzenia nieznanego typu (poprawna koperta) zachowane, pomijane w obliczeniach, baner „Niepełne przetwarzanie”; odzyskiwanie z kwarantanny | `validate.js` (`classifyEvent`), `store.js`, `sync-compat.test.mjs` |
| D-057 | Aktualizacja kodu tylko za zgodą („Nowa wersja — odśwież”); oddzielona od synchronizacji danych | `build.mjs` (sw.js), `app.js` (`setupUpdates`), `sync_update.py` C/D |
| D-058 | Format `2027-sync.json` bez zmian | `bundle.js` |

## C. Decyzje redesignu (Fazy 3–4)
| ID | Treść | Potwierdzenie |
|---|---|---|
| D-059 | Jedno źródło tokenów `tokens.css`; warstwa komponentów `system.css`; **nazwy klas używane przez moduły i testy bez zmian** | `tools/build.mjs` (kolejność plików), E2E |
| D-060 | Inter (OFL) lokalnie jako podzbiór znaków aplikacji (32 KB), fallback systemowy | `public/fonts/`, `tokens.css` (`@font-face`) |
| D-061 | Motyw domyślnie ciemny; przełącznik ciemny/jasny/systemowy; preferencje UI per urządzenie w localStorage, poza synchronizacją | `src/ui/prefs.js`, `index.html`, E2E |
| D-062 | Panel boczny: grupy Dzień/Trening/Dieta/Nauka/System, ikony Lucide; telefon: Dziś, Dieta, Trening, CFA + Więcej | `registry.js`, `app.js`, E2E |
| D-063 | Akcent indygo `#4845D2` (jasny) / `#A5A8FF` (ciemny) | `tokens.css`, a11y |
| D-055 | Kolory statusów jako tokeny z wariantem dla obu motywów; audyt axe-core jako stały test | `npm run a11y` (od Fazy 5.0 także stany: `STATES`), `tests/unit/tokens.test.mjs` |

## C2. Decyzje Fazy 5.0 (stabilizacja, 24.09.2026)
| ID | Treść | Potwierdzenie |
|---|---|---|
| D-065 | Dane syntetyczne w testach bez plików użytkownika (fikcyjne, generowane, tylko w katalogu tymczasowym) | `tests/e2e/fixtures.py`, `e2e.py`, `sync_update.py` |
| D-066 | Odnośniki `#id` w obrębie strony: przewinięcie + fokus, bez zmiany trasy | `app.js` (`inPageLink`), E2E „Meal Prep: skrót fazy…” |
| D-067 | `theme-color` i manifest w kolorze motywu domyślnego (ciemny); `status-bar-style` bez zmian (`default`) | `src/index.html`, `public/manifest.webmanifest` |

## C3. Decyzje Fazy 5 — Trening i CFA (24.09.2026)
| ID | Treść | Potwierdzenie |
|---|---|---|
| D-068 | Licznik przerwy: tylko dzień bieżący, czas z planu, stan lokalny (bez zdarzeń, bez synchronizacji) | `trening.js` (`restBar`), `calc/training.js` (`restSeconds`), E2E z zegarem, unit |
| D-069 | Karta „Następna seria” i podsumowanie sesji — wyłącznie z planu i dziennika | `trening.js`, `calc/training.js` (`nextSet`), E2E, unit |
| D-070 | CFA: zaległe = przed dziś i nieodhaczone; panel zaległych, filtr w harmonogramie, filtr/wyszukiwanie error logu | `cfa.js`, `calc/cfa.js` (`cfaPace`), E2E z zegarem, unit |

## C4. Decyzje Fazy 5 — Dieta i Zapasy (24.09.2026)
| ID | Treść | Potwierdzenie |
|---|---|---|
| D-071 | Dieta: kolejność godzin, następny posiłek, zwarte pozycje, składniki z Zapasów, sekcje rzadkie zwinięte | `dieta.js`, `calc/diet.js` (`mealTimes`, `nextMeal`), unit, E2E z zegarem |
| D-072 | Zapasy: przegląd, siatka akcji, „Do kupienia” z „Kupione”, zwarte wiersze, pasek zapasu, zwinięte korekty | `zapasy.js`, `calc/inventory.js` (`runway`), unit, E2E (dane syntetyczne), a11y z danymi |
| D-073 | Kierunek „premium personal OS” w ramach tokenów, bez efektów i metryk bez danych | `REDESIGN-SPEC.md` §1 |

## C5. Decyzje Fazy 5 — Meal Prep, Suplementacja, Bezpieczeństwo, Rekompozycja, Dane (24.09.2026)
| ID | Treść | Potwierdzenie |
|---|---|---|
| D-074 | Meal Prep: składniki na jutro, oznaczenia kart, bieżąca karta, zwinięte tabele | `mealprep.js`, `calc/inventory.js` (`coverage`), unit, E2E |
| D-075 | Suplementacja: minione/następna pora, zapas suplementów z „Kupione” | `suplementy.js`, E2E z zegarem i danymi syntetycznymi |
| D-076 | Bezpieczeństwo/Rekompozycja: nagłówki, „Wyczyść filtry”, wyszukiwanie w planie; link przechowywania tylko przy identycznej nazwie | `bezpieczenstwo.js`, `rekompozycja.js`, `zapasy.js`, E2E |
| D-077 | Dane: synchronizacja na górze, bez zmian mechanizmu | `dane.js`, E2E, `e2e:sync` |

Decyzje użytkownika wydane przed Fazą 3 (w rozmowie, zapisane jako D-060…D-063): mobile 4 + Więcej (Dziś, Dieta, Trening, CFA);
grupy panelu jw. „o ile analiza kodu potwierdzi” — **potwierdzone** polem `domain` w rejestrze; motyw „systemowy jako domyślny
… (ale domyślnie dark)” — **interpretacja: domyślnie ciemny + przełącznik z opcją systemowego — zatwierdzona przez użytkownika 24.09.2026**; akcent indygo dobrany wg WCAG; Lucide; Inter tylko przy
nieistotnym wzroście paczki — spełnione przez podzbiór.

## C6. Decyzje Fazy 5 — arkusze treningu (D-105)

- Arkusze i instrukcje ćwiczeń są renderowane z danych ustrukturyzowanych, z nazwami i opisami tekstowymi obok oznaczeń kolorystycznych.
- Ekstraktor zachowuje oryginalne źródła i sprawdza, czy struktura odtwarza ich treść; zmianę formatu źródła traktuje jako błąd wymagający przeglądu.
- Rozszerzenie dotyczy prezentacji danych treningowych; dziennik treningu i jego model zdarzeń pozostają bez zmian.

## C7. Dziennik szczegółów sesji (D-106, 23.10.2026)

- Nowy typ zdarzenia `train.detail` (zgoda użytkownika): jeden dokument na dzień, „ostatni zapis wygrywa”; serie, stoper i ich zdarzenia bez zmian.
- Walidacja w magazynie tylko daty i zwykłego JSON (zgodność w przód, jak D-056) — szczegóły pól sprawdza formularz (`fieldOk`), odczyt toleruje wartości nieznane.
- Panel „Dziennik sesji” w widoku Trening: sekcje zwijane (`details.tl-sec`), wybory jako przyciski z `aria-pressed`/`aria-checked` i znakiem ✓ (stan nie tylko kolorem), pola ≥ 44 px, zapis po zmianie pola bez przerysowania (fokus zostaje).
- Bez automatycznej oceny kolana i bez metryk bez danych (zasada 6); waga, sen, obwody — poza zakresem (G-20).

## C8. Poprawki audytu z 23.10.2026 (D-107, 24.10.2026)

- „Cofnij” w Zapasach cofa całą operację (także zapis zbiorczy) i liczy stan tak, jakby jej nie było; kolejne „Cofnij” sięga dalej (stos), cofnięcie nie wraca. Podpowiedź przycisku mówi, co zostanie cofnięte; w Historii dopisek „cofnięcie”.
- Pole liczbowe zapisujące dane: puste ≠ 0 (stan bez zmian i komunikat w obszarze `#toast`).
- Widok zależny od daty i godziny odświeża się sam: zmiana dnia → przerysowanie w tle (`softRender`); „Teraz” w „Dziś” aktualizowane w miejscu (punktowo, jak P2) — przewinięcie, fokus i rozwinięte sekcje zostają.
- Zmiana w innej karcie: doczytanie do tej samej instancji magazynu i przerysowanie w tle — wpis w polu i otwarte okno nie giną.
- Teksty z godzinami (MPW, sloty Pielęgnacji) wyłącznie z danych planu, bez godzin i dni wpisanych na sztywno.

## C9. Ryzyka i ulepszenia z audytu 23.10.2026 (D-108, 24.10.2026)

- „Czas własny”: slot nauki bez bloku poza planem CFA — mniejszy, bez koloru domeny (`.slot.is-own`), dawki i podpunkty bez zmian; slot w czasie bloków MPW nazywa je z godzinami, bloki zostają w karcie „Nauka MPW”.
- Trening: pasek dni z tygodnia wybranego dnia (z datą każdego dnia) i przełączanie tygodni; na telefonie zakres tygodnia i „Ten tydzień” w pierwszym wierszu, krótkie „Poprzedni / Następny” w drugim (pełna nazwa w `aria-label`).
- Dane → Kopie automatyczne: opis działania kopii i podgląd przed przywróceniem stanów Zapasów (okno `sheet()`), zapis jako jedna operacja do cofnięcia.
- Podgląd importu postępu CFA mówi, z którego planu jest plik i które bloki zostaną oznaczone; plik z innego planu — „Nie można zaimportować”.
- Zadania bloków MPW poza pakietem aplikacji (wczytywane w module); gdy się nie wczytają — baner, reszta planu działa.

## C10. System 2.0 — nowocześniejszy wygląd całej aplikacji (D-110, 24.10.2026)

Polecenie użytkownika (24.10.2026): szeroki audyt designu i wygląd „bardziej nowoczesny, futurystyczny, a jednocześnie praktyczny”.
Zmienia kierunek z D-073 w części „unikaj” (szkło, gradienty) — w granicach poniżej; układ informacji, klasy, dane i logika bez zmian.
- **Głębia przez światło:** tło „aurora” (poświata w kolorze modułu; w „Dziś” — bieżącego punktu planu), krawędź światła kart (`--rim`)
  i miękki cień także w motywie ciemnym, chłodniejsza paleta (jasny `#f3f4f7`, ciemny `#090a0f`), większe promienie (10/14/20/28).
- **Szkło tylko na elementach pływających:** pływający pasek dolny („soczewka” aktywnej sekcji), pływający panel boczny, pasek tytułu
  po przewinięciu (telefon), nagłówek arkusza, liczniki przerwy, przyklejone skróty; krycie dobrane pod kontrast ≥ 4,5:1.
- **Dziś:** najpierw „Teraz” (pasek upływu czasu punktu i „zostało N min”), potem „Wymaga uwagi” jako zwarta lista, kafle KPI
  w kolorach domen z jednostką pomniejszoną, podsumowania jako przewijany pas na telefonie (plan dnia bliżej góry ekranu),
  **plan dnia jako oś czasu** (linia wypełniana upływem czasu w bieżącym punkcie).
- **Nawigacja praktyczniej:** nowy moduł / widok otwiera się od góry, „Wstecz” wraca do miejsca; przełączniki segmentowe nie łamią się
  w dwa wiersze; strzałki dni na telefonie bez etykiet (nazwa w `aria-label`); tydzień w 7 kolumnach dopiero od 1500 px.
- **Ruch z funkcją:** wejście ekranu (CSS, bez opóźnienia renderu), sprężysty nacisk, arkusz zamykany przeciągnięciem (D-112: także za treść), znacznik „teraz”
  (pulsujący do D-112, potem ze stałą poświatą), odsłonięcie nowego motywu kołem (View Transitions — tylko tu; przy zmianie trasy opóźniały przerysowanie).
- **Preferencje systemu przed efektami:** mniej ruchu, mniej przezroczystości, więcej kontrastu, wymuszone kolory.
- Pierścienie postępu z gradientem i poświatą, wykresy z ograniczoną wysokością, kreślone strzałki rozwijania, nowa ikona aplikacji
  (znak „27” w pierścieniu — `tools/app_icons.py`).

## C11. Dopracowanie po liście otwartych spraw (D-111, 25.10.2026)
- **Dziennik sesji bez kolana** (decyzja użytkownika): sekcje Basen / Rower / Sauna / Notatka; dawne wpisy kolana niewidoczne, nieusuwane.
- **Font:** podzbiór Inter odtwarzalny skryptem (`tools/fonts.py`), ten sam wygląd (porównanie pikseli: 0 różnic), pokrycie całego Latin-1
  i interpunkcji (’ “ € … w tekstach wpisywanych przez użytkownika), Latin Extended-A, ș ț, znaki łączące (tekst NFD) i symboli interfejsu
  (← → ≤ ≥ ≈ ≠ ✓ ⌘); emoji i znaki z selektorem emoji — font systemowy. Pliki 32 → 61 KB.
- **Pielęgnacja w „Dziś”:** znacznik kroku przypiętego do slotu innego wariantu dnia — w slocie tego dnia o tej porze.

## C12. iPhone: przewijanie i arkusze (D-112, 25.10.2026)
- **Bez animacji nieskończonych** w widokach przewijanych (także samym `transform`): przeliczanie stylów w każdej klatce przewijania;
  wskaźniki „teraz” — stała poświata zamiast pulsu. Strażnik w `run_d110`: brak animacji nieskończonych w „Dziś”.
- **Bez kodu w czasie przewijania:** pasek tytułu przez `IntersectionObserver`, pozycje widoków zapisywane przy zmianie trasy, przywracanie ręczne.
- **Przewinięcie nie „szarpie”:** na górę od razu przy zmianie modułu; przywracanie („Wstecz”, przerysowanie w miejscu) tylko bez dotyku w międzyczasie.
- **Arkusz:** przeciąganie w dół za nagłówek albo za treść u góry (zdarzenia dotyku — na iOS zdarzenia wskaźnika przegrywały z przewijaniem).
- **Zakładka bieżącego modułu** — ponowne dotknięcie przewija na górę (konwencja iOS).

## C13. System 3.0 „Precision” (D-113, 31.10.2026)
- **Warstwa** `src/ui/precision.css` doklejana po `system.css` (build: tokens → styles → system → precision; CSS minifikowany).
- **Kolor:** grafitowa paleta zaprojektowana w OKLCH, zapisana w hex (test kontrastu `tokens.test.mjs`); akcent do wyboru w Ustawieniach
  (indygo domyślnie, turkus, bursztyn — `data-accent` na `<html>`, kontrast każdego wariantu w teście); bez poświaty „aurora” i kart z gradientem.
- **Typografia:** Inter Display (opsz 32, grubości 500–800, podzbiór `tools/fonts.py` → `inter-display.woff2`) — nagłówki i duże liczby (`--font-display`).
- **Mniej ramek i plakietek:** metadane nagłówków jako jedna linia z kropkami; plakietki stanu = ikona + słowo (`statusBadge`, `statusInfo.label`), bez emoji.
- **Liczby z wykresami z prawdziwych danych** (`metric`, `charts.js`: mini-wykres, obszar, pierścień udziałów, mapa ciepła, oś zapasu).
- **Powłoka:** pasek górny na komputerze (poza `<main>`), strona Ustawienia (`#/ustawienia`, preferencje urządzenia), paleta ⌘K z poleceniami,
  komunikat z akcją („Cofnij”, 10 s), stan synchronizacji w pasku górnym.
- **Nowe zapisy tylko przez `setting`** (bez nowych typów zdarzeń): dawki `supp.dose:*`, lista zakupów `zapasy.shop:*` — jeden klucz na pozycję.

## C14. System 4.0 „Instrument” (D-114, 18.11.2026 — etap 1: fundament i prototyp)
- **Kierunek:** aplikacja jako precyzyjny przyrząd — tarcze, podziałki, świecące dane na głębokiej czerni; zasady: jeden przyrząd na ekran,
  ruch jako odpowiedź (jednorazowy, bez pętli — D-112), bezpośrednia manipulacja z odpowiednikiem przyciskiem, dane świecą — reszta milczy,
  czas zawsze widoczny, szybkość jest częścią wyglądu (≤ 100 ms reakcji przy procesorze × 4).
- **Warstwy kaskady:** `@layer legacy, instrument` — style do D-113 w `legacy` (kaskada wewnątrz bez zmian, sprawdzone zrzutami piksel w piksel),
  nowy system w `src/ui/instrument.css` (zawsze nad `legacy`, bez podbijania specyficzności). Reguły przenoszone z `legacy` moduł po module.
- **Tokeny:** kolory w OKLCH (test kontrastu przelicza OKLCH na sRGB; test gamutu), skala pisma 8 stopni, 4 promienie, `--hair` / `--tick`
  (linie i podziałki), `--lum` (poświata danych: 1 ciemny, 0 jasny), `--face` (tarcza), głęboka czerń `data-oled` (tylko motyw ciemny).
- **Elementy sygnaturowe (prototyp):** tarcza dnia (`dial.js`), pigułka „na żywo” (`live.js`), gest przesunięcia (`gestures.js`), ruch (`motion.js`),
  tryb skupienia Treningu (`trening_focus.js`, wake lock `wakelock.js`), dźwięki interfejsu (`signal.js` → `sfx`).
- **Etap 2 (po akceptacji 18.11.2026):** nagłówki-bohaterowie jako tytuł strony, przełącznik widoków jako pasek zakładek (`.seg-wrap.is-view`), płaskie listy, gesty na listach (`SWIPE_RULES`), tryby skupienia Nauki i gotowania (`focus.js`), wykresy z odczytem wartości, własny pasek dolny i karty „Dziś”, porządki w `legacy`, strażnik `tools/visual`.
- **Nie robimy:** animowanych teł i shaderów, paralaksy, neonu, szkła na kartach z treścią, pętli, wykresów i „wniosków” bez danych (§6.6 audytu).

## D. Zasady nienaruszalne (skrót — pełna lista w `CLAUDE.md`)
1. Nie zmieniaj modelu danych, typów zdarzeń, bazy `p2027`, formatu `2027-sync.json`, logiki `reduce()`/resolvera.
2. Nie dodawaj automatycznej synchronizacji ani automatycznego przeładowania.
3. Żadnych danych prywatnych w repo; żadnych metryk bez danych; żadnych makiet zamiast funkcji.
4. Nie usuwaj funkcji, zakładek, testów; nie zmieniaj nazw klas używanych w testach bez aktualizacji testów w tym samym kroku.
5. Nazwy dawek suplementów w „Dziś” wyłącznie w planie dnia (D-041/D-064).
6. Tylko tokeny z `tokens.css`; każdy nowy kolor z wariantem jasnym i ciemnym i sprawdzonym kontrastem.
7. Zmiana wymagająca naruszenia powyższych → zatrzymaj się i zapytaj użytkownika.

## E. Punkty otwarte (nierozstrzygnięte)
- ~~G-20~~ — **zamknięte (D-111, 25.10.2026):** kolano usunięte z dziennika sesji; waga, sen, obwody — nie w aplikacji.
- ~~D-031~~ — **zamknięte (D-111):** pliki CFA v3 nieaktualne po planie V44.
- ~~D2, I9, I12~~ (Etap 4 audytu 25.09.2026) — **zamknięte bez wdrożenia (D-111, decyzja użytkownika 25.10.2026).**
- ~~Potwierdzenie wyglądu na iPhonie (Safari i PWA)~~ — **potwierdzone przez użytkownika 24.09.2026** dla wersji `4e68589` (wszystkie punkty `REDESIGN-TESTING.md` §5).
  naprawy synchronizacji, wersji sprzed redesignu).

## C15. Strażnik wizualny i stan interfejsu (D-115, 18.11.2026)

- Każdy push poza `main`, PR i publikacja: zadanie `wizualny` w „Testy 2027” — zrzuty 30 widoków × 390/1280 px × ciemny/jasny dla bazy
  i bieżącego commitu, różnice w podsumowaniu i artefakcie. Zmiana stylów, która **nie** ma zmieniać wyglądu (porządki, przenoszenie reguł
  między warstwami) — osobna linia `[wygląd bez zmian]` w opisie commitu: wtedy każda różnica zatrzymuje testy.
- Przerysowanie w miejscu i podmiana fragmentu zachowują rozwinięte sekcje i przesunięte paski (klucze: `id` › `data-key` › tekst nagłówka).
  Sekcja, która ma się zwijać po akcji, musi to robić jawnie (np. `ontoggle` + stan w module), nie przez przerysowanie.
- Testy wyglądu także w WebKit (Safari): `npm run e2e:webkit`.
- D-116: w okresie dwóch planów nauki (CFA i MPW) „Dziś” ma jeden kafel **„Nauka”** (suma bloków, podpowiedź „CFA a/b · MPW c/d”) i obie karty
  planów; zakładka paska — plan „główny” w danym okresie (MPW 12.11–21.03, CFA poza tym oknem), drugi w „Więcej”. „Zadania bloku” — cel dotykowy 44 px.
- D-118: dzień poza planem — Dieta bez „obowiązuje dziś” i „Następnego posiłku” (notatka „Dziś poza planem”), Zapasy z chipem „poza planem” zamiast fazy;
  ekran startowy iOS w kolorze tła motywu ciemnego ze znakiem aplikacji. Plan przebudowy 4 modułów („Instrument+”) — propozycja w `docs/PLAN_PRZEBUDOWY_MODULOW_2026-11-22.md`.
- D-119 („Instrument+”): przycisk odhaczenia — okrąg w kolorze domeny z literą/numerem, po odhaczeniu wypełnienie i rysowany znacznik, sprężyste
  „pyknięcie” tylko przy zmianie (bez wibracji); przyrządy modułów — pierścień pór (Suplementacja), trzy pierścienie pór (Pielęgnacja), ścieżka planu
  i pierścień bloków dnia (Nauka); minione, w całości wykonane pory zwinięte do jednej linii; tytuł bloku = temat, źródło jako tom/dział/strony;
  kalendarz nauki — nasycenie zamiast „0/3”; szacunek tempa zawsze z etykietą „szacunek”; komputer — 2 kolumny w Suplementacji (zapytanie kontenera).
- D-122 (dokumenty do druku): PDF A4 w języku wizualnym aplikacji — tokeny jasnego motywu (kopie w `tools/pdf/doc.css`, kolory domen), Inter,
  okładka z eyebrow domeny i liczbą kluczową, sekcje z numerem, tabele „compact”, kropki dni tygodnia, ramki ostrzeżeń jak w aplikacji; stopka tylko z tytułem
  i numerem strony (bez dat i nazwy projektu).
- D-123 (nowe plany nauki): „Zadania bloku” w częściach — zadania (bez etykiety), Wskazówka, Kryterium ukończenia, Pytanie kontrolne, Materiały
  (`.cf-task-part`, `.cf-task-l`, `.cf-links`; odsyłacz https — link, plik użytkownika — etykieta z nazwą pliku w podpowiedzi); linia źródła bez „.pdf”
  i bez adresów arkuszy KNF (pełna linia w podpowiedzi) — także w planie dnia i karcie „Nauka MPW” w „Dziś”; plan CFA — sekcja „Etapy planu”.

## C16. Kierunek „Horyzont” i etap 0 (D-124, 22.12.2026)

- Decyzje użytkownika po audycie graficznym i plan etapów 1–5: `docs/RAPORT_D124.md` §1 i §7. Do czasu przełącznika wyglądu (etap 1) obowiązuje
  „Instrument” z poprawkami etapu 0.
- **Kolory planów nauki:** MPW — niebieski `--mpw`, CFA — cyjan `--cfa`, studia — fiolet `--regen`; ten sam kolor w module, „Dziś”, Tygodniu
  i Kalendarzu. Błękit poza nauką — `--blue`. Nowe miejsce z kolorem planu: `data-domain="mpw"` / `data-plan="mpw"`, bez wpisywania koloru.
- **Zapis:** przecinek dziesiętny, „28%”, „4 / 6”, „B … · W … · T … g”, daty słowne w nagłówku i „wt 12.01” na liście; bez dat technicznych
  i emoji w interfejsie. Funkcje: `ui/text.js`, `pct`/`plural` w `dom.js`, `headDate`/`listDate`/`spanDate` w `dates.js`.
- Fragmenty rozdzielone „ · ” nie łamią się w środku (`parts()`, `.nw`); w wąskiej komórce tabeli — podział także przed „(” i „→”.
- „Poprzedni / Następny”: zawsze jeden rząd, cel 44 px, odstęp pod spodem; znaczniki planu Nauki — jeden rząd przewijany w bok.

## C17. „Horyzont”, etap 1 — język koloru, pisma i światła (D-125, 22.12.2026)

- **Dwa style obok siebie** do zakończenia etapów 2–5: `data-look="horyzont"` (Ustawienia → Wygląd → Styl) albo brak atrybutu = „Instrument”.
  Reguły „Horyzontu” wyłącznie w `src/ui/horyzont.css`, każda pod `:root[data-look="horyzont"]`; wartości wyłącznie w `tokens.css`.
- **Światło zamiast farby** (uwaga użytkownika: kolory głęboko nasycone, nie jaskrawe i nie płaskie): wykonane świeci, plan jest ciemnym szkłem, „teraz” jest
  źródłem światła. Każda dziedzina ma rampę od nocy do żaru (`--g0…--g4`); w danych używane są górne stopnie, na niebie dolne.
- **Niebo:** linia horyzontu pod nagłówkiem, światło w miejscu godziny (`--hf`: 06:00 po lewej, północ po prawej). W „Dziś” barwy z wysokości słońca nad
  Warszawą, w modułach z rampy dziedziny. W jasnym motywie osobna, pastelowa skala (nie przyciemniona noc).
- **Sterowanie bez koloru:** przycisk główny `--cta` biały na czarnym (w jasnym odwrotnie), wybrana pozycja przełącznika — jaśniejsze szkło, bieżący widok — linia światła.
- **Pismo:** jeden krój, trzy szerokości z osi `wdth` (tekst 100%, nagłówki 109%, duże liczby 115%); bez wersalików; minuty i dane pomocnicze mniejsze
  i spokojniejsze niż kalorie, dni i postęp (uwaga użytkownika).
- **Dostępność:** tekst na niebie ma mocniejszy drugi plan (`--sky-2`), kontrast mierzony z pikseli (`tests/e2e/horyzont.py`); przy
  „Zwiększ kontrast”, w druku i przy kolorach wymuszonych niebo znika, a przy „Zmniejsz przezroczystość” pływające elementy są nieprzezroczyste.

## C18. „Horyzont”, etap 2 — „Dziś” i dolny pasek (D-126, 22.12.2026)

- **Jedna linia czasu zamiast kart:** czas biegnie od lewej do prawej, wieże to punkty planu, światło to „teraz”. Tarcza dnia zostaje w obecnym wyglądzie.
- **Jeden duży odczyt:** w nauce strony, w treningu ćwiczenie z ciężarem i powtórzeniami, w posiłku kalorie. Minuty są małe (uwaga użytkownika), kalorie i postęp duże.
- **Szczegóły od razu, nie za przyciskiem** (uwaga użytkownika do prototypu): strony, przepisy, zadania, RIR, przerwy i gramy widać bez rozwijania; pod rozwinięciem — wskazówki,
  kryteria i materiały.
- **Rysunek tylko z danych:** okna wież to strony, pytania lub serie; pasek stron pokazuje miejsce w książce; każdy rysunek ma opis słowny i liczbę obok.
- **Scena ciemna także w jasnym motywie** — niebo i światło potrzebują tła; wiersze poniżej są jasne.
- **Kapsuła zamiast ikony „Dziś”:** pokazuje porę dnia i upływ bieżącego punktu; w innych modułach zastępuje pigułkę ze slotem, więc nic nie jest pokazane dwa razy.
- **„Nauka” zamiast dwóch pozycji:** jedna pozycja paska dla MPW i CFA, plan przełącza się w nagłówku.

## C19. „Horyzont” stylem domyślnym (D-127, 22.12.2026)

- **Domyślnie „Horyzont”, do wyboru „Poprzedni”.** Powód: po etapie 2 użytkownik dalej widział stary wygląd, bo nowy trzeba było włączyć ręcznie. Kto świadomie wybrał „Poprzedni”, zostaje przy nim.
- **Nazwa „Poprzedni”** zamiast „Obecny” — „obecny” przestał być prawdą. W dokumentach sprzed D-127 „obecny wygląd” oznacza styl „Poprzedni” („Instrument”).
- **Do końca etapu 5 moduły mają nowe kolory i stary układ.** To stan przejściowy; układ zmienia się modułami, według `docs/HORYZONT.md`.
- **Kolor startowy** (`theme-color`, manifest) `#050508`, żeby start aplikacji nie migał innym odcieniem. Obrazy startowe iOS mają jeszcze `#090a0d` — wymiana przy etapie 4.

## C20. „Horyzont”, etap 3 — Nauka i skupienie nauki (D-128, 23.12.2026)

- **Postęp pokazany raz.** Poprzedni układ powtarzał go pięć razy (liczba, pierścień, znaczniki, pasek, karta zaległych). Teraz: panorama i cztery fakty.
- **Realizacja zamiast szacunku końca.** Plany D-123 mają dni gęste, luźne i wolne, więc założenie równego tempa dawało mylącą datę.
- **Praca dyplomowa jako widok w Nauce, bez nowego modułu** (od D-132 osobny moduł, patrz C22)**.** Tylko odczyt, bo pisania nie da się odhaczyć; „Za Tobą” jest opisane jako godziny minionych dni.
- **Kalendarz z niebem dnia** (godzina 17:00) zamiast mapy ciepła: długość dnia i liczba bloków widoczne naraz.
- **Szczegóły w wąskiej kolumnie zawsze jedna pod drugą.** Dwukolumnowy układ z „Dziś” nachodził na siebie w kalendarzu na komputerze.

## C21. „Horyzont”, etapy 3–5 — wszystkie ekrany (D-129–D-131, 23.12.2026)

- **Jedna budowa każdego ekranu:** niebo z jedną dużą liczbą, wykres jako suwak, fakty, treść. Kto zna jeden moduł, zna wszystkie.
- **Rzadsze działania pod „Więcej działań”** (Zapasy) zamiast rzędu równych przycisków. Żadna funkcja nie zniknęła.
- **Ta sama kolejność czynności w obu stylach.** Zapisy porównuje test: te same kliknięcia muszą dać te same zdarzenia.
- **Bezpieczeństwo i Rekompozycja to dokumenty do czytania:** spis i artykuł, a liczby (temperatury, czasy, fazy) jako przyrządy.
- **„Więcej” pokazuje wartości, nie same nazwy** — pole bez danych ma tylko nazwę, bez wymyślonych liczb.
- **Dane bez przebudowy logiki:** synchronizacja i kopie są krytyczne, więc zmienił się tylko układ i nagłówek.
- **Ruch jednorazowy i do wyłączenia.** Kurtyna niczego nie opóźnia: nowy ekran jest już pod nią.
- **Własny arkusz na obszar i nazwy klas z obszarem.** Krótkie klasy powtórzone na dwóch ekranach dwa razy zepsuły ekran, którego nikt nie ruszał.

## C22. Praca dyplomowa w menu i nowe pola planów (D-132, 24.12.2026)

- **Praca dyplomowa to osobna pozycja w grupie „Nauka”**, na wyraźną prośbę użytkownika. Ma własny kolor (`--thesis`) i znak pióra; pasek na telefonie bez zmian — „Nauka” otwiera plan najbliższego egzaminu, a od maja pracę.
- **Bezpieczeństwo żywności poza panelem bocznym, nie poza aplikacją.** To dokument do sprawdzenia przy gotowaniu i zakupach, więc odnośniki są w Diecie i Zapasach, a także w „Więcej” i wyszukiwarce. Panel zachował 13 pozycji i mieści się bez przewijania.
- **Lista pytań jako lista, klucz zwinięty.** Odpowiedzi obok pytań psułyby sprawdzian, dlatego otwiera je dopiero „Pokaż odpowiedzi”.
- **Dwa akty w jednym bloku to dwa wiersze**, każdy ze swoimi stronami. Jeden ciąg numerów nie mówił, której ustawy dotyczy.

## D-134: Poranek, Sprawy i Przypomnienia (25.12.2026)
- **Bez nowej zakładki.** Wpis poranny to okno z „Dziś”, a Pomiary i Sprawy to widoki pod „Dziś”.
- **Największa liczba w Pomiarach to średnia z 7 dni**, nie ostatni pomiar, bo plan ocenia tempo, a nie pojedynczy dzień. Pas na wykresie to zakres tempa z planu.
- **Pasek „Poranek” znika po wpisie i po południu.** Nie zalicza się do „Wymaga uwagi”: brak pomiaru nie jest zaległością.
- **Klasy wspólne dla obu stylów `mat-*`** w `instrument.css`; „Horyzont” dostraja je w `horyzont-czas.css`.
