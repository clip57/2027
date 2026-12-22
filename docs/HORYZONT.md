# HORYZONT — dokument przejęcia projektu

Kompletna instrukcja wdrożenia wyglądu „Horyzont” dla kogoś, kto widzi projekt pierwszy raz (nowe konto Claude, nowa sesja, inna osoba).
Zawiera decyzje użytkownika, zasady, stan kodu, dokładny opis każdego ekranu do zrobienia, testy, sposób publikacji i pułapki. Wszystko, czego
potrzeba, jest w tym repozytorium: nie licz na dostęp do rozmów ani prywatnych stron, w których projekt powstawał.

Stan na 22.12.2026. Po każdym etapie zaktualizuj §2, §5 i właściwy rozdział etapu.

**Spis treści**

1. [Pierwsze kroki](#1-pierwsze-kroki)
2. [Stan prac i kolejność](#2-stan-prac-i-kolejność)
3. [Decyzje i uwagi użytkownika](#3-decyzje-i-uwagi-użytkownika)
4. [Język wyglądu: zasady, światło, kolor, pismo, ruch](#4-język-wyglądu)
5. [Co już jest w kodzie](#5-co-już-jest-w-kodzie)
6. [Prototyp i zrzuty wzorcowe](#6-prototyp-i-zrzuty-wzorcowe)
7. [Etap 3 — części wspólne](#7-etap-3--części-wspólne)
8. [Etap 3 — Nauka](#8-etap-3--nauka)
9. [Etap 3 — Trening](#9-etap-3--trening)
10. [Etap 3 — Zapasy](#10-etap-3--zapasy)
11. [Etap 3 — tryb skupienia](#11-etap-3--tryb-skupienia)
12. [Etap 4 — Tydzień, Rok, Stojak, ikony, przejścia](#12-etap-4)
13. [Etap 5 — pozostałe moduły](#13-etap-5)
14. [Po etapie 5](#14-po-etapie-5)
15. [Testy, budżety, kontrola wyglądu](#15-testy-budżety-kontrola-wyglądu)
16. [Praca na gałęzi, publikacja, dokumentacja](#16-praca-na-gałęzi-publikacja-dokumentacja)
17. [Pułapki](#17-pułapki)
18. [Otwarte sprawy i pomysły na później](#18-otwarte-sprawy-i-pomysły-na-później)
19. [Słownik: prototyp i aplikacja](#19-słownik-prototyp-i-aplikacja)

---

## 1. Pierwsze kroki

1. Przeczytaj `CLAUDE.md` (zasady bezwzględne), potem ten plik. `docs/PRZEKAZANIE.md` opisuje resztę projektu, `docs/PULAPKI.md` znane błędy.
2. Uruchom aplikację i prototyp obok siebie:

   ```bash
   npm ci
   npm run build                                   # dist/web i dist/single/2027.html
   python3 -m http.server 8765 -d dist/web         # aplikacja: http://localhost:8765/#/dzis (startuje w „Horyzoncie”)
   node docs/horyzont/prototyp/build.mjs           # prototyp do dist/prototyp (npm run build kasuje cały dist/, więc prototyp buduj po nim)
   python3 -m http.server 8766 -d dist/prototyp    # prototyp: http://localhost:8766/#/nauka
   ```
3. Obejrzyj zrzuty w `docs/horyzont/wzory/` (nazwy w §6). To one, razem z prototypem, są wzorem. Opis słowny w tym pliku mówi, skąd wziąć dane, co musi
   zostać i jak ekran ma się zachowywać; jeżeli opis i prototyp się różnią, ważniejszy jest opis.
4. Sprawdź §2: który etap jest następny i czy nie trwa okres bez zmian układu (20.02–20.03.2027).
5. Pracuj na gałęzi. Na `main` trafia tylko to, co użytkownik kazał opublikować słowem „Publikuj” (§16).

**Najważniejsze pięć rzeczy, jeśli masz czas tylko na nie:**

- Wygląd zmienia się wyłącznie pod `data-look="horyzont"`. Styl „Poprzedni” ma zostać bez zmian co do piksela (pilnuje tego strażnik wizualny).
- Dane, zdarzenia, synchronizacja, dawki, gramatury, godziny i teksty źródłowe są nietykalne. Przebudowa dotyczy tylko warstwy widoku.
- Żadna funkcja obecnego widoku nie może zniknąć. Prototyp nie pokazuje wszystkich — listy „Musi zostać” w §8–§13 są obowiązkowe.
- Liczby na ekranie pochodzą z prawdziwych danych. Prototyp ma przykładowe odhaczenia (`src/store.js`), nie przenoś ich.
- Repozytorium jest publiczne. Żadnych danych osobowych, leków, planu pielęgnacji, kluczy ani adresu projektu chmury.

## 2. Stan prac i kolejność

| Etap | Zakres | Stan | Dokument |
|---|---|---|---|
| Audyt i prototyp | pomiary 29 widoków, kierunek, trzy wersje prototypu | zrobione, zaakceptowane 22.12.2026 | ten plik, §3–§6 |
| 0 | dwanaście poprawek spójności (oba style) | opublikowane 22.12.2026 | `RAPORT_D124.md` |
| 1 | tokeny, krój „Horyzont Sans”, niebo, przełącznik stylu | opublikowane 22.12.2026 | `RAPORT_D125.md` |
| 2 | „Dziś” jako linia czasu, dolny pasek z kapsułą | opublikowane 22.12.2026 | `RAPORT_D126.md` |
| 2a | „Horyzont” stylem domyślnym, testy modułów w tym stylu, ten dokument | D-127 | `RAPORT_D127.md` |
| **3** | **Nauka, Trening, Zapasy, tryb skupienia** | **następny** (kolejny numer decyzji: D-128) | §7–§11 |
| 4 | Tydzień, Rok, Stojak, własne ikony, przejścia | do zrobienia | §12 |
| 5 | Dieta, Suplementacja, Meal Prep, Pielęgnacja, Kalendarz, Bezpieczeństwo, Rekompozycja, Dane, Więcej, Ustawienia | do zrobienia | §13 |
| Koniec | decyzja o usunięciu stylu „Poprzedni” | tylko za zgodą użytkownika | §14 |

**Jak to dziś wygląda dla użytkownika:** „Dziś” i dolny pasek mają nowy układ. Pozostałe moduły mają nowe kolory, krój i niebo w nagłówku, ale stary układ
kart. Dlatego aplikacja nie przypomina jeszcze prototypu poza „Dziś”. To właśnie zmieniają etapy 3–5.

**Okres bez zmian układu:** od 20.02 do 20.03.2027 (ostatnie cztery tygodnie przed egzaminem MPW, 20.03.2027 11:00). W tym czasie tylko poprawki błędów. Etapy
3–5 trzeba więc opublikować przed 20.02 albo odłożyć na po 20.03.

**Etap 3 dziel na cztery części**, każda z osobnym commitem i kontrolą: Nauka → Trening → Zapasy → skupienie. Kolejność wynika z tego, co jest używane codziennie
i co daje najwięcej wspólnych części dla następnych ekranów.

## 3. Decyzje i uwagi użytkownika

### 3.1. Osiem decyzji (wszystkie przyjęte: „Akceptuję wszystko”)

1. **Kierunek „Horyzont”.** Czas biegnie od lewej do prawej na każdym ekranie, ekran otwiera jeden duży odczyt, światło znaczy „teraz”.
2. **Kolor tylko w danych i na niebie.** Przycisk główny biały na czarnym, w jasnym motywie czarny na białym.
3. **Mona Sans** (u nas „Horyzont Sans”) w trzech szerokościach zamiast Inter.
4. **Niebo nad linią czasu** liczone z położenia słońca nad Warszawą.
5. **Płynne przejścia** między skalami i ekranami, zawsze skończone; przy ograniczeniu ruchu natychmiastowa zmiana.
6. **Dolny pasek:** kapsuła „Dziś” oraz Dieta, Trening, Nauka, Więcej. Własny wybór pozycji zostaje.
7. **„Dziś” bez powtórzeń.** Dawki, blok i trening w jednym miejscu (zgodnie z D-041 i D-064).
8. **„Stojak”** (telefon poziomo) i **własne ikony**.

Decyzja dziewiąta (22.12.2026): **„Horyzont” jest stylem domyślnym** na każdym urządzeniu; w Ustawieniach zostaje powrót do stylu „Poprzedni” (D-127).

### 3.2. Uwagi do wyglądu — dosłownie, wciąż obowiązują

> „Kontynuuj pracę, ale nie chciałbym aż tak jaskrawych kolorów, a jeśli już to żeby były nowoczesne a nie takie płaskie i płytkie. To mają być głęboko nasycone
> kolory futurystyczne. Ponadto ta liczba minut szczególnie w niektórych przypadkach jest zbyt rzucają się w oczy. Tak isotne informacje jak kalorie, dni itd
> zdecydowanie są uzasadnione ale minuty może trochę mniej. (…) Bardzo podoba mi się przyznaje efekt tego wschodu i zachodu słońca. Jeśli chodzi o same treści
> chciałbym żeby były jednak bardziej futurystyczne, nowoczesne, nieszablonowe a nie zwykły tekst na płaskim tle.”

> „Akceptuję wszystko i podoba mi się nowy wygląd ale chciałbym żeby było więcej intensywnych kolorów w tych wizualizacjach. Chciałbym też jednak więcej szczegółów,
> bo jednak poprzedni wygląd daje więcej kluczowych informacji (też kilka zbednych, ale nowy znowu za mało). Szczególnie istotne to przy planach CFA, MPW, treningu
> itd, bo tam szczegoly duża waza np ktore strony przeczytac, jakie cwiczenie dokladnie z parametrami itd.”

> „przede wszystkim chcę, żeby przyciski odznaczania były ładniejsze, a nie tak toporne”

### 3.3. Co z nich wynika

- Kolory **głębokie i nasycone**, oddane światłem i przejściem, nie płaską plamą. Każda dziedzina ma rampę od nocy do żaru (§4.3).
- Wielką cyfrą pokazuj **to, na czym zależy**: strony, serie, kalorie, dni do egzaminu, produkty do kupienia. Minuty zostają zwykłym tekstem („do 17:33, zostało 41 min”).
- Szczegóły są na wierzchu, nie pod kliknięciem: w Nauce **strony, akt lub rozdział, zadania**, w Treningu **ćwiczenie, serie × powtórzenia, ciężar, RIR, przerwa, zakres ruchu**.
- Treść jest rysowana: strony jako miejsce w książce, serie jako słupki, przerwa jako łuk, RIR jako kropki, posiłek jako widmo makroskładników. Obok zawsze liczba tekstem.
- Efekt wschodu i zachodu zostaje i jest podpisem całej aplikacji.
- Użytkownik zostawia decyzje projektowe wykonawcy: **decyduj sam, nie pytaj o warianty wyglądu**, pracuj bardzo dokładnie. Pytaj tylko o dane, plan, usuwanie funkcji i publikację.

## 4. Język wyglądu

### 4.1. Pięć zasad

1. **Czas biegnie od lewej do prawej.** W każdym module ta sama oś: Nauka liczy dni do egzaminu, Trening serie do końca, Zapasy dni do pustej półki.
2. **Ekran otwiera jeden odczyt.** Jedna duża liczba i jedno działanie pod nią. Nie powtarzaj tej samej liczby w innej formie na tym samym ekranie.
3. **Światło znaczy teraz.** Świeci to, co trwa. Wykonane jest jasne i coraz mocniejsze ku teraźniejszości, plan to ciemne szkło, zaległe ma sam kontur.
4. **Kolor należy do danych.** Napisy i przyciski są białe albo czarne. Jedna dziedzina to jeden kolor w całej aplikacji.
5. **Linia zamiast ramki.** Wiersze dzieli cienka linia albo odstęp. Ramkę dostaje tylko to, co można nacisnąć albo zamknąć.

**Czego nie dodawać:** animowanego tła, szkła na kartach z treścią, neonowych poświat, kart 3D, wykresów bez danych, podpowiedzi udających sztuczną inteligencję,
ocen w rodzaju „Focus Score”, wibracji, emoji. Tekstu wersalikami też nie.

### 4.2. Budowa ekranu modułu

Od góry do dołu, tak samo w każdym module:

```
┌ niebo ──────────────────────────────┐  zakładki główne (np. MPW, CFA), pod nimi zakładki widoku
│  67 dni                             │  największa liczba z jednostką
│  Egzamin MPW  sob 20.03.2027, 11:00 │  wiersz identyfikacji (15 px)
│  ▂▅▇▅▂ ▅▇▅▂ ▅▇▅▂ … wykres           │  dane stoją na linii horyzontu, światło w miejscu „teraz” (--f)
├ horyzont ───────────────────────────┤  jasna kreska najmocniejsza pod światłem
│  odczyt wykresu · tytuł · przycisk   │  ziemia: barwa dziedziny gaśnie do tła
│  fakty: podpis / wartość / dopisek   │
└─────────────────────────────────────┘
  treść: wiersze na tle strony, bez ramek
```

- **Scena (niebo i ziemia) jest ciemna w obu motywach.** W jasnym motywie ma zaokrąglone dolne rogi 26 px, a treść pod nią leży na jasnym tle.
- Górny pasek aplikacji przyjmuje kolory sceny, dopóki scena jest na ekranie (`.app:has(> .main.is-hz:not(.is-past))`, `IntersectionObserver`).
- Tło sceny mierzy się **od horyzontu** w górę (1400 px) i w dół (1600 px), więc nie zależy od wysokości treści.
- Światło to trzy warstwy: pionowe przejście `g2 → g1 → g0`, plama światła przy horyzoncie w punkcie `--f` (ok. 300 × 210 px, `g4 → g3 → g2`) i druga barwa nieba `gz`
  w prawym górnym rogu. Pod horyzontem odbicie: jasna kreska 2 px, poświata 13 px i plama 430 × 170 px. Na wierzchu ziarno, które rozprasza schodki przejść.
- „Dziś” i widoki czasu (Tydzień, Rok, Stojak) mają **prawdziwe niebo** z `sky.js`; moduły mają niebo z rampy swojej dziedziny.

### 4.3. Kolory

Wszystkie wartości są w `src/ui/tokens.css` (sekcja D-125) w OKLCH. Nie wpisuj kolorów nigdzie indziej. Tło strony: `#050508` w ciemnym, `#f3f4f8` w jasnym.

| `data-domain` | Co oznacza | Barwa | Token pojedynczy |
|---|---|---|---|
| `mpw` | Nauka MPW | błękit kobaltowy | `--mpw` |
| `cfa` | Nauka CFA | cyjan | `--cfa` |
| `train` | trening, sauna | pomarańczowa czerwień | `--train` |
| `diet`, `prep` | posiłki, zapasy, zakupy, meal prep | zieleń | `--prep` |
| `care` (i `data-mod="suplementy"`) | dawki, pielęgnacja | bursztyn | `--care` |
| `thesis` | praca dyplomowa | magenta | rampa |
| `studies` | studia | fiolet | `--regen` jako kolor znaków |
| `exam` | egzamin, obrona | kość słoniowa | rampa |
| `regen` | sen | indygo | rampa |
| `home` (i Dane, Więcej, Ustawienia) | dom, praca zawodowa, czas własny, system | chłodna szarość | rampa |

**Rampa światła dziedziny:** `--g0` noc, `--g1` toń, `--g2` nasycenie, `--g3` światło, `--g4` żar, `--gz` druga barwa nieba. Z rampy liczone są w `horyzont-dzis.css`:
`--fill` (szkło planu), `--edge` (krawędź), `--lit` i `--lit-ink` (wykonane i znak na nim), `--s0…--s2` (stopnie danych), `--peak`. `--lum` równe 1 w ciemnym motywie
i w scenie, 0 w jasnym, wybiera stronę mieszania; dzięki temu jedna reguła obsługuje oba motywy.

**Pułapka zmiennych:** zmienna zbudowana z `var(--g…)` musi być zadeklarowana na elemencie z `[data-domain]`, bo tam następuje podstawienie. Nowy element z własną
dziedziną dostaje atrybut `data-domain`, a nie klasę koloru.

| Stan danych | Wygląd | Znaczenie |
|---|---|---|
| wykonane | wypełnienie `--lit`, coraz jaśniejsze ku „teraz” | zdarzenie jest w dzienniku |
| teraz | biel albo `--peak`, światło na horyzoncie | trwa |
| zaplanowane | ciemne szkło `--fill` z krawędzią `--edge` | przed Tobą |
| zaległe | sam kontur, środek ciemny | minęło, bez zdarzenia |
| poza planem | `--g0` albo brak elementu | nic do zrobienia |

Kolor nigdy nie jest jedynym nośnikiem znaczenia: obok jest liczba, podpis albo znak. Makroskładniki: `--p-on` białko, `--c-on` węglowodany, `--f-on` tłuszcz.
Ostrzeżenia mają `--warning` i `--danger` razem ze znakiem.

### 4.4. Pismo

Jeden krój „Horyzont Sans” (podzbiór Mona Sans 2.000, licencja OFL, plik `public/fonts/OFL-MonaSans.txt`, nazwa zmieniona, bo „Mona” jest zastrzeżona). Osie: szerokość
87,5–125%, grubość 400–800; 154 znaki w dwóch plikach, 75 KB. Nowy znak w tekstach → `python3 tools/fonts.py`.

| Rola | Telefon | Komputer | Szerokość / grubość |
|---|---|---|---|
| największa liczba ekranu | 104 px (92 przy 4 znakach, 76 przy 5 i więcej) | tak samo | 119% / 470, odstęp liter −0,05 em |
| liczba w panelu „Teraz” (`--z-num`) | 76 px | 80 px | 115% |
| odczyt stron (`--z-read`) | 36 px | 38 px | 112% |
| tytuł bieżącej pozycji (`--z-now`) | 32 px (`is-dlt` powyżej 56 znaków: mniejszy) | 40 px | 109% / 600 |
| tytuł widoku (`--z-title`) | 26 px | 42 px | 108% / 640 |
| nagłówek sekcji (`--z-h2`) | 24 px | 24 px | 108% / 650 |
| wiersz planu (`--z-row`) | 18 px | 18 px | 100% / 600 |
| tekst, fakty (`--z-text`, `--z-lead`) | 15 i 17 px | tak samo | 100% |
| najmniejszy tekst (`--t-1`) | 13 px | 13 px | 100% |

Nic poniżej 13 px. Zapis zdaniowy. Liczby, daty i jednostki wyłącznie przez wspólne funkcje (`ui/text.js`, `ui/dom.js`, `core/dates.js`, `nb` i `ranges` z `ui/hz.js`). Zakres stron
łamie się tylko po przecinku. Po „z” dopełniacz: „4 z 7 bloków”, „0 z 1 bloku” (`gen`).

### 4.5. Sterowanie

| Element | Wymiary i wygląd | Funkcja w kodzie |
|---|---|---|
| przycisk główny | 54 px, promień 27, białe światło (przejście z `--g4` do bieli), ciemny napis | `btn()`, `link()` z `ui/hz.js`, klasa `hz-btn` |
| przycisk cichy | ten sam kształt, szkło z cienką krawędzią (`is-quiet`); mniejszy 44 px | jw. |
| przycisk okrągły | 44 px, w wierszu akcji 54 px, sama ikona z nazwą dla czytnika | `roundBtn()`, `roundLink()` |
| kafel odhaczenia | 44 × 44 px, promień 11–12; litera bloku, numer serii albo ikona, po odhaczeniu znacznik; stany: plan, teraz, zaległy, wykonany | `tile()` na bazie `checkBtn` |
| kafel bez odhaczania | ten sam kształt bez krawędzi | `iconTile()` |
| rozwijanie | cały wiersz 44 px, strzałka po prawej, treść budowana po otwarciu | `more()`, `row()` |
| zakładki główne | 20–21 px, aktywna grubsza z linią światła 2 px pod spodem | `.hz-scales` |
| zakładki widoku | 15 px, wysokość 44 px, aktywna na szkle; na telefonie jeden rząd przewijany w bok, aktywna przewinięta na środek | do zrobienia w etapie 3 |

Każdy cel dotykowy ma co najmniej 44 px. Każdy gest ma odpowiednik w przycisku. Jeden przycisk główny na ekran.

### 4.6. Ruch

Tylko trzy ruchy, każdy się kończy i każdy znika przy `prefers-reduced-motion` albo ustawieniu „Ruch: spokojny”:

1. **Zmiana skali lub modułu** — „kurtyna”: stare niebo rozsuwa się od linii horyzontu (do 700 ms), wykres wschodzi od dołu. Tylko przy zmianie modułu lub dziedziny; zmiana
   zakładki w module to sam wschód wykresu. Filtry, odhaczanie i pierwsze otwarcie niczego nie ruszają.
2. **Zapłon** — odhaczony kafel i odpowiadające mu okno na wykresie rozbłyskują raz.
3. **Zamknięcie dnia** — wieczorem linia dnia jest cała zapalona i pojawia się podsumowanie z samych liczb.

Bez animacji nieskończonych (sprawdza to test), bez kodu w zdarzeniu `scroll` (sprawdza linter), bez animowania rozmiaru i filtra w dużych obszarach.

### 4.7. Jasny motyw i komputer

- Jasny motyw nie jest odwróceniem ciemnego: scena zostaje ciemna, tło strony jest chłodnobiałe, dane pod sceną używają ciemniejszych stopni rampy (`--lum: 0`), przycisk główny jest czarny.
- Próg układu szerokiego: **1000 px**. Drugi próg: **1360–1400 px** (trzy kolumny panelu, wykres obok liczby).
- Na komputerze liczba stoi po lewej, wykres po prawej (szerokość wykresu = treść − 420 px, od 1360 px − 480 px). Marginesy 40 px, na telefonie 16 px.
- Lista i szczegóły stoją obok siebie; na telefonie szczegóły są w nagłówku albo pod wierszem.
- Zostaje obecny panel boczny aplikacji (252 px, zwinięty 80 px). Wąska szyna 104 px z prototypu to propozycja na etap 4 — nie zmieniaj panelu przy okazji.

### 4.8. Dostępność i zachowanie

- WCAG 2.1 AA w obu motywach. Kontrast tekstu na niebie liczony z pikseli (`horyzont.py`), bo axe nie ocenia gradientów.
- Każdy wykres ma `role="img"` z opisem albo jest suwakiem (`role="slider"`, `aria-valuetext`, strzałki, PageUp i PageDown o 7, Enter = kliknięcie). Wartości są też w tekście.
- Odczyt pod wykresem ma `aria-live="polite"` i stałą wysokość, żeby treść nie skakała.
- Po odświeżeniu widoku fokus i przewinięcie zostają na miejscu. Szerokie tabele przewija się z klawiatury (`tabindex="0"`, `role="region"`, nazwa).
- Cyfry liczników mają stałą szerokość — licznik nie drga.

## 5. Co już jest w kodzie

### 5.1. Przełącznik i warstwy

- `src/ui/prefs.js`: `LOOKS`, `lookPref()`, `isHoryzont()`, `setLook()`, `applyTheme()`. Pamięć urządzenia `p2027.look`; brak wpisu i nieznana wartość oznaczają „Horyzont”,
  tylko `instrument` włącza styl „Poprzedni” (D-127). Poza dziennikiem zdarzeń i synchronizacją.
- `src/index.html`: krótki skrypt w `<head>` ustawia `data-look`, motyw i kolor paska przeglądarki przed pierwszym renderem. Warunek stylu musi być identyczny z `lookPref()` (pilnuje `sky.test.mjs`).
- Style: `@layer legacy, instrument, horyzont`. „Horyzont” ma dwa pliki: `src/ui/horyzont.css` (kolory i powierzchnie wspólnych elementów, bez zmian siatki) oraz
  `src/ui/horyzont-dzis.css` („Dziś” i pasek, własny układ). Każda reguła pod `:root[data-look="horyzont"]`. Nowe widoki dostają nowe pliki (§7.1).
- Akcent z Ustawień działa tylko w stylu „Poprzedni”, w „Horyzoncie” wiersz jest ukryty.

### 5.2. Części do ponownego użycia

| Plik | Co daje |
|---|---|
| `src/ui/sky.js` | `sunAlt`, `sunTimes`, `skyColors`, `skyRange`, `light(min)`, `paintSky(root, date, min)`, `clearSky`, `inkOn`, `mix` — położenie słońca (52,23° N, 21,01° E, czas letni liczony), barwy nieba dla sześciu wysokości słońca |
| `src/ui/skyline.js` | `skyline(o)` — linia dnia: wieże, oś godzin, dawki, suwak czasu z klawiatury i dotyku; `silhouette(date, points, state)` — mała sylwetka dnia (Tydzień, Stojak, kafle); `skyBand`, `KIND_ICON`, `KIND_NAME`, `hm` |
| `src/ui/gauges.js` | `sourceIndex`, `pageRuler`, `testRuler` (miejsce stron i zadań w całym źródle), `setsGauge` (serie na tle ostatniej sesji), `dials` (RIR, przerwa, zakres ruchu), `energyBar`, `spectrum` (posiłek), `arc` (łuk postępu), `cells` |
| `src/ui/hz.js` | `svg`, `blend`, `nb`, `ranges`, `btn`, `link`, `roundBtn`, `roundLink`, `tile`, `iconTile`, `more`, `facts`, `row`, `openRows`, `scales` |
| `src/ui/capsule.js` | kapsuła „Dziś” w pasku i jej odświeżanie z zegarem |
| `src/core/calc/day-points.js` | `kindOf`, `dayPoints`, `pointAt`, `pointNow`, `elapsed`, `isStudy`, `KIND_DOMAIN` — punkty dnia z rodzajem |
| `src/core/calc/block-read.js` | `readBlock(b)` → źródła, akty, strony PDF i druku, zakresy zadań; `shortRead`, `rangeCount`, `modeText` |
| `src/modules/dzis_hz_kit.js` | `model(ctx, date, peek)` — stan i zapisy dnia; `read`, `indexOf`, `sizeOf`, `planOf`, `setsText`, `lastText`, `ingredients`, `doseList`, `stepList`, `careList`, `timer` |
| `src/modules/dzis_hz_read.js` | `reading(c, b, big)` — pełny opis czytania; `readingShort`, `mainTask`, `details(b)` — zadania, wskazówka, kryterium, powroty, materiały |
| `src/modules/dzis_hz_rows.js` | `blockRow`, `doseRow`, `exerciseList`, `warmupList`, `pointRow`, `ribbon(date, rows)` — wiersze na wstędze nieba |
| `src/modules/dzis_hz_panel.js` | `nowPanel(c, p)` — panel dla każdego rodzaju punktu |

### 5.3. „Dziś” w „Horyzoncie” (etap 2) — wzór dla następnych widoków

- `renderDzis` w `dzis.js` wybiera `renderDzisHz` (`dzis_hz.js`), gdy `isHoryzont()`. Dane obu wersji liczy `dzis_data.js`. **Tak samo zrób w pozostałych modułach.**
- Skale: Teraz (`#/dzis`), Dzień (`#/dzis?s=dzien` i `?d=`), Tydzień (`?v=tydzien`, jeszcze stary układ), Miesiąc (`#/kalendarz`, jeszcze stary układ).
- Części: linia dnia, panel „Teraz”, „Dalej”, „Wymaga uwagi” (zaległe bloki od razu do odhaczenia), „Dziś w liczbach”, zapasy, plany nauki, aktywność, jutro. Od 20:00 podsumowanie, po ostatnim
  punkcie „Jutro od rana”.
- Podgląd innej godziny niczego nie zapisuje i sam wraca. Bloki nauki można odhaczyć z wyprzedzeniem, dawek i treningu nie.
- Dolny pasek: kapsuła (niebo o tej godzinie, pierścień upływu punktu), w „Dziś” podpis z datą, w innych modułach nazwa punktu i „do HH:MM”. Zastępuje tam pigułkę „na żywo”; pigułka zostaje dla przerw i
  minutników. „Nauka” otwiera bieżący plan, a MPW i CFA przełącza się na górze widoku.

## 6. Prototyp i zrzuty wzorcowe

**Prototyp** (`docs/horyzont/prototyp/`, opis plików w `README.md`) to samodzielna strona, która czyta plan i liczy tymi samymi funkcjami co aplikacja (alias `#app` → `src/`). Odhaczenia, ciężary, stany zapasów i wpisy
błędów są przykładowe i żyją tylko w pamięci strony. Teksty pielęgnacji są zastępcze.

```bash
node docs/horyzont/prototyp/build.mjs [katalog]                    # domyślnie dist/prototyp
python3 docs/horyzont/prototyp/zrzuty.py [strona] [cel] [filtr]    # zrzuty wzorcowe (WebP)
```

W konsoli strony: `__h.chwila('2027-01-12', '16:52', 'nauka', { w: 'plan' })` ustawia datę, godzinę, moduł i parametry; `__h.ustawMotyw('light')` zmienia motyw. Gdyby po przebudowie aplikacji prototyp przestał się budować,
otwórz commit, w którym go dodano: `git worktree add ../prototyp $(git log --format=%h -1 --diff-filter=A -- docs/horyzont/prototyp/build.mjs)`. Nie naprawiaj prototypu kosztem aplikacji. To wzór, nie produkt.

**Zrzuty** (`docs/horyzont/wzory/`): `<ekran>-<390|1440><d|l>.webp`, `d` ciemny, `l` jasny (tylko wybrane). Dzień wzorcowy to wtorek 12.01.2027: 16:52, nauka 17:05, trening 18:41.

| Etap | Zrzuty |
|---|---|
| 2 (zrobiony, do porównań) | `dzis-nauka`, `dzis-cfa-zadania`, `dzis-trening`, `dzis-obiad`, `dzis-studia`, `dzis-egzamin`, `dzis-dzien` |
| 3 Nauka | `nauka-dzien`, `nauka-cfa`, `nauka-zalegle`, `nauka-harmonogram`, `nauka-kalendarz`, `nauka-bledy`, `nauka-plan`, `nauka-praca`, `nauka-arkusz` |
| 3 Trening | `trening-sesja`, `trening-statystyki`, `trening-historia` |
| 3 Zapasy | `zapasy-stany`, `zapasy-zakupy` |
| 3 Skupienie | `skupienie-nauka`, `skupienie-trening` |
| 4 | `tydzien`, `rok`, `stojak` |
| 5 | `dieta-posilki`, `suplementacja`, `mealprep`, `pielegnacja`, `kalendarz`, `rekompozycja`, `bezpieczenstwo`, `wiecej`, `dane`, `ustawienia` |

**Czego w prototypie nie ma, a w aplikacji musi zostać:** dodawanie i edycja pozycji w Zapasach, import paragonu, historia i „Cofnij”, kopia, raport tekstowy, korekta zużycia dnia, operacje zbiorcze, sortowanie, skrót do Przypomnień; wszystkie
funkcje „Dane”; import i eksport dziennika błędów; paleta ⌘K i skróty klawiatury; wydruk A4; ukrywanie kart w „Dziś”; serie opcjonalne; Recall; okno „Plan nadrabiania”; komunikaty o niedostępnych danych i zdarzeniach z nowszej wersji.

## 7. Etap 3 — części wspólne

Zbuduj je najpierw, przy Nauce. Kolejne ekrany tylko z nich korzystają.

### 7.1. Pliki

| Nowy plik | Zawartość |
|---|---|
| `src/ui/hz-head.js` | nagłówek modułu `head()`, zakładki `tabs()`, małe okno wykresu `scene()` |
| `src/ui/hz-chart.js` | suwak wykresu `probe()`, panorama, krzywa narastająca `hill()`, pasek postępu `bar()`, słupki `columns()`, legenda `legend()` |
| `src/ui/horyzont-moduly.css` | układ i wygląd nagłówka, wykresów, list i filtrów; dopisz do listy arkuszy w `tools/build.mjs` i do `styles-guard.test.mjs` |
| `src/modules/study_hz.js`, `trening_hz.js`, `zapasy_hz.js` | widoki; w razie potrzeby podziel jak „Dziś” (`_kit`, `_rows`). Żaden plik nie powinien przekroczyć ok. 250 wierszy |
| `src/modules/study_data.js`, `trening_data.js`, `zapasy_data.js` | obliczenia i zapisy wyjęte z obecnych modułów, wspólne dla obu stylów |
| `src/core/calc/realization.js` | „Realizacja, 14 dni” (§8.4) z testem jednostkowym |

**Zasada podziału:** najpierw wyjmij z obecnego modułu dane i zapisy do `*_data.js`, uruchom testy w stylu „Poprzedni” i strażnika wizualnego (0 różnic), dopiero potem pisz widok „Horyzontu”. Moduł wybiera widok w jednym miejscu: `if (isHoryzont()) return renderStudyHz(root, ctx, P)`.
Adresy (`#/mpw?v=…&d=…`, `#/trening?v=…`, `#/zapasy?s=…&q=…`) zostają takie same w obu stylach, żeby działały odsyłacze, paleta ⌘K i skróty w manifeście.

### 7.2. Nagłówek `head()` (w prototypie `pole()`, `moduly.js`)

| Pole | Znaczenie |
|---|---|
| `domain`, `name` | dziedzina (rampa) i nazwa dla czytnika (`h1` ukryte wizualnie) |
| `main`, `views` | zakładki główne i zakładki widoku; aktywna ma `aria-current="page"` (odsyłacz) albo `aria-pressed` (przycisk) |
| `num`, `unit` | największa liczba i jednostka obok niej; klasa `is-4` przy 4 znakach, `is-5` przy 5 i więcej |
| `id` | wiersz: najpierw pogrubiona nazwa, potem krótkie fakty, zawijane między faktami |
| `chart`, `light`, `under` | wykres stojący na horyzoncie, położenie światła 0–1, wysokość podpisów pod horyzontem w px |
| `title`, `sub`, `body`, `actions`, `extra` | bieżąca pozycja: tytuł (`is-dlt` powyżej 56 znaków), zdanie pod nim, przyrządy, przyciski, rozwijanie |
| `facts` | do czterech trójek `[podpis, wartość, dopisek]`; na telefonie dwie kolumny, na komputerze jeden rząd |

Na pozostałych zakładkach tego samego modułu nagłówek jest skrócony (`is-short`): bez tytułu i przycisków, z wykresem i faktami.

### 7.3. Suwak wykresu `probe()` (w prototypie `badacz()`)

`role="slider"`, `tabindex="0"`, `aria-valuemin/max/now/valuetext`. Mysz: samo najechanie, dotyk: przesunięcie poziome (`touch-action: pan-y`, żeby strona dalej się przewijała). Strzałki ±1, PageUp i PageDown ±7, Home i End, Enter i kliknięcie = `onPick(i)`. Światło nagłówka idzie za wskaźnikiem i wraca po
zjechaniu. Odczyt: pierwszy element pogrubiony (np. data), dalej wartości; jeden wiersz o stałej wysokości.

### 7.4. Pozostałe

- **`scene()`** — wykres w treści strony: tytuł, małe niebo dziedziny, dane na horyzoncie, odczyt i legenda pod spodem.
- **`bar(n, done, late)`** — do 48 pozycji każda jest osobną komórką, powyżej ciągły pasek z podziałem. Zawsze z opisem „12 z 40, zaległe 3”.
- **`hill()`** — plan narastająco jako grzbiet z ciemnego szkła, wykonanie jako światło najjaśniejsze przy dzisiejszym dniu, kreska „dziś”.
- **Wiersz bloku:** użyj `blockRow` i `ribbon` z „Dziś”. Lista bloków jednego dnia leży na wstędze nieba tej daty.
- **Filtry:** pole szukania z ikoną, listy wyboru z podpisem nad polem, wynik w jednym zdaniu (`aria-live`): „24 bloki, 21,2 h, 310 stron”. Filtry działają w miejscu (`region`, `swap`), bez przerysowania strony, a stan trzymają w adresie jak dziś.
- **Pusty stan:** jedno zdanie, co widać i co zrobić. Bez rysunku.

## 8. Etap 3 — Nauka

Moduły `mpw` i `cfa` (wspólny widok `src/modules/study.js`, konfiguracje `CFA_PLAN`, `MPW_PLAN`). Wzór: `prototyp/src/nauka.js`, `odczyt.js`, `czesci.js`, `wiersz.js`; zrzuty `nauka-*`.

### 8.1. Nagłówek

- **Zakładki główne:** MPW, CFA, Praca dyplomowa. Wejście „Nauka” z paska otwiera plan najbliższego egzaminu (do 20.03.2027 MPW, do 13.05.2027 CFA, potem praca dyplomowa). „Praca dyplomowa” to nowy widok do odczytu: adres `#/mpw?v=praca`, bez nowego modułu i bez zapisów.
- **Zakładki widoku:** Dzień, Zaległe (z liczbą), Harmonogram, Kalendarz, Błędy (z liczbą), Plan. Parametry adresu: brak, `zalegle` (nowy; stary link `v=harmonogram&zal=1` działa dalej), `harmonogram`, `kalendarz`, `log`, `plan`.
- **Liczba:** dni do egzaminu, jednostka „dni” albo „dzień”. Po ostatnim bloku planu: „do egzaminu”; po egzaminie: liczba wykonanych bloków i „Po egzaminie”. Przed startem planu: dni do startu.
- **Wiersz identyfikacji:** „Egzamin MPW”, „sob 20.03.2027, 11:00”, krótki fakt o formule egzaminu z konfiguracji planu („120 pytań, 180 minut”).
- **Panorama całego planu** (na horyzoncie): kolumna = dzień od pierwszego bloku do egzaminu, komórka = blok (wysokość 10 px na telefonie, 13 px na komputerze, odstęp 2 px). Wykonane jasne, zaplanowane z ciemnego szkła, zaległe sam kontur, nad dniem z arkuszem biały znacznik 4 px.
  Ostatnia kolumna to egzamin (pełna wysokość), dzisiejszy dzień to biała kreska. Suwak: „Dziś, 12.01 · 6 bloków, wykonane 4”, dla dnia z arkuszem także nazwa sesji. Kliknięcie otwiera ten dzień. Legenda pod spodem: wykonane, zaplanowane, zaległe, arkusz.
- **Bieżący blok** (telefon i widok Dzień; na komputerze zamiast tego panel po prawej): trwający albo najbliższy niewykonany. Zdanie: „**Teraz, do 17:33**, blok Q, lektura, 10 stron”, „**Dziś, 18:00** …” albo „**śr 13.01, 06:45** …”. Pod nim czytanie: strony największą cyfrą, akt lub rozdział,
  miejsce w książce, przepisy, zadania. Rozwijane „Zadania, wskazówka, kryterium”. Przyciski: „Blok wykonany” i okrągły „Tryb skupienia”; dla bloku z innego dnia „Zobacz śr 13.01”.
- **Fakty:** Bloki „102 z 394”, Godziny „90,1 z 349,9 h”, Zaległe „2” z dopiskiem „1,8 h” albo „na bieżąco”, „Realizacja, 14 dni” (§8.4).

### 8.2. Widoki

| Widok | Telefon | Komputer (od 1000 px) |
|---|---|---|
| **Dzień** | nagłówek dnia ze strzałkami; podsumowanie „4 z 6 bloków, 5 h 18 min, 41 stron”; wiersze bloków z rozwijaniem; „Oznacz cały dzień”, „Wyczyść dzień”; „Następny dzień z blokami” z tematami i „Otwórz” | lista po lewej, po prawej pełny panel wybranego bloku (parametr `b`), ten sam co „Teraz” w „Dziś” |
| **Zaległe** | „Do nadrobienia: 7 bloków”, suma czasu i stron, od najstarszych, grupy według dat; wiersze od razu do odhaczenia; przycisk „Plan nadrabiania” otwiera obecne okno | to samo w szerszej kolumnie |
| **Harmonogram** | od bieżącego tygodnia; „Pokaż minione tygodnie: n”, „Pokaż kolejne tygodnie: n” (po 1–2 tygodnie); tydzień z liczbą wykonanych, dzień z liczbą bloków i czasem; filtry: szukanie, status, kategoria, tryb | jw., filtry w jednym rzędzie |
| **Kalendarz** | miesiące od bieżącego, siatka pn–nd; pole dnia ma barwy prawdziwego nieba tej daty o 17:00, w nim kreski bloków; podpisy „arkusz”, „egz.”; pod siatką bloki wybranego dnia; „Pokaż minione miesiące: n” | siatki po dwie, wybrany dzień po prawej, przyklejony |
| **Błędy** | „Dziennik błędów: n wpisów”, podział według rodzaju, lista od najnowszych; formularz: temat, rodzaj (7 do wyboru), reguła | lista i formularz obok siebie |
| **Plan** | „Postęp na tle planu” (krzywa z suwakiem), Etapy (pasek na osi całego planu z kreską dziś), Arkusze (data, sesja, godziny, liczba pytań, „wykonany”, „zaległy”, „za 12 dni”), Źródła lektury albo Działy CFA, Obszary KNF, Kategorie, Tryby pracy; każda pozycja: nazwa, „12 z 40”, pasek, strony i zakres dat; powyżej 10 pozycji „Pokaż pozostałe: n” | dwie kolumny |
| **Praca dyplomowa** | liczba godzin całego planu pisania; obrona 21.06.2027; słupek na każdy dzień pisania z suwakiem; fakty: Dni pisania, Pierwszy dzień, Ostatni dzień, Za Tobą; lista według miesięcy z godzinami | jw. |

Dane pracy dyplomowej: `week.thesis`, `thesisBlocks` i punkty dnia rodzaju `thesis` (`dayPoints`). Zdarzeń wykonania pisania nie ma, więc pokazuj **godziny w planie**, a „Za Tobą” podpisz jako godziny z dni, które minęły, nie jako wykonanie.

### 8.3. Musi zostać (obecny `study.js`)

Recall i jego wiersz; „Plan do wczoraj” i „Z wyprzedzeniem”; „Szacunek końca” zastępuje „Realizacja” (§8.4); okno „Plan nadrabiania” z podziałem na dni; minutnik 53 min przy bloku i wejście w skupienie; źródło w podpowiedzi; zadania wczytywane na żądanie (`planTasks`, `loadPlanTasks`) z komunikatem, gdy ich nie ma;
„Oznacz cały dzień” przez `recordMany`; filtry w adresie z licznikami; import i eksport CSV i JSON dziennika błędów; punktowe odświeżanie (`region`, `swap`, `rowOf`, `headOf`); numer wersji planu w `cfa.done` i `mpw.done` (`doneExtra`); przełączanie MPW ↔ CFA; stany przed planem, po planie i po egzaminie.

### 8.4. „Realizacja, 14 dni”

Zastępuje w „Horyzoncie” tempo z `calc/tempo.js`, które przy nierównych planach D-123 bywa mylące (dni z 3 i z 9 blokami liczą się tak samo).

- Bierze bloki zaplanowane od 14 dni wstecz **do wczoraj**. Wynik: „97%”, dopisek „70 z 72 bloków”.
- Blok liczy się jako wykonany, gdy jest odhaczony teraz (także z opóźnieniem). Blok z dzisiaj nie obniża wyniku.
- Bez zaplanowanych bloków w tym oknie (początek planu, przerwa) zamiast procentu: „Do końca planu” i „4,2 bloku dziennie” (pozostałe bloki przez pozostałe dni planu).
- Czysta funkcja `realization(blocks, isDone, today, days = 14)` → `{ planned, done, pct }`, test jednostkowy: początek planu, okno bez bloków, wszystko wykonane, nic nie wykonane, dni bez bloków, 100% nie z zaokrąglenia (99,6% to „99%”).
- W stylu „Poprzedni” zostaje obecny szacunek.

### 8.5. Drobne błędy do naprawienia przy okazji

- Liczba stron „(13 s.)” rozrywa się w wierszach między liczbą a „s.” — twarda spacja.
- Nie powtarzaj postępu: dziś jest pokazany pięć razy (liczba, pierścień, znaczniki, pasek, karta zaległych). W nowym widoku: panorama, fakty i nic więcej.

## 9. Etap 3 — Trening

Moduł `trening` (`src/modules/trening.js`, `trening_log.js`, `trening_sheets.js`). Wzór: `prototyp/src/trening.js`, `serie.js`, `cwicz.js`; zrzuty `trening-*`.

### 9.1. Trening (widok sesji)

- **Zakładki główne:** Trening, Statystyki, Historia.
- **Liczba:** „15 serii”; w trakcie „5 z 15 serii”; na końcu „15 serii, komplet”. Dzień z rowerem lub basenem: „55 min”, sama sauna: „20 min” lub „40 min”.
- **Identyfikacja:** nazwa sesji, „wt 12.01, 18:05–19:35”, „Faza 2”.
- **Tydzień na horyzoncie:** siedem kolumn (przyciski), rząd = ćwiczenie, komórka = seria; rower i basen jako pole `55′`, sauna `20′`. Pod kolumną dzień i skrócona nazwa („Rower, ABS”, „Sauna ×2”). Dzisiejsza kolumna w świetle, wybrana z `aria-pressed="true"`. Poprzedni i następny tydzień: przyciski ← →, w granicach planu.
- **Następna seria:** nazwa ćwiczenia, „**Seria 3 z 3**, 3 × 10–12 powt.”, przyrządy: `setsGauge` (słupki serii na tle ostatniej sesji) i `dials` (RIR, przerwa, zakres ruchu); „Ostatnio wt 05.01 **52,5 kg × 12, 12**”; objaśnienie gwiazdki, jeśli plan ją ma. Przyciski: „Seria wykonana” i „Tryb skupienia”.
- **Fakty:** Ćwiczenia, Poprzednio (objętość, serie, czas tej samej sesji), Sauna (minuty, temperatura z planu), Koniec (kryterium z arkusza sauny).
- **Treść:** nagłówek dnia; „Rozgrzewka: 12 min, 6 kroków” (rozwinięta, dopóki nie ma żadnej serii); ćwiczenia; „Schłodzenie”.
- **Ćwiczenie:** numer albo znacznik, nazwa, nazwa angielska i mięśnie, „3 × 10–12”; przyrządy; progresja i uwaga; „Ostatnio …”, „Szacowany 1RM 71,3 kg, +4,2 od początku” z małą krzywą (dla ćwiczeń bez ciężaru „Najlepsza seria”); wiersz każdej serii: kafel z numerem, pola kg, powtórzenia (albo sekundy), RIR. Podpowiedzi
  wartości są szare i pochodzą z poprzedniej serii, a gdy jej nie ma — z ostatniej sesji; zapis dopiero po odhaczeniu lub wpisaniu. Rozwijane „Technika, błędy, wideo”: ruch, mapa mięśni, ustawienie, kluczowe punkty, zakres, błędy, wideo.
- **Prawa kolumna (na telefonie niżej):** notatka dnia z fazami, czas treningu (Rozpocznij, Zakończ, ±1 min), mięśnie sesji, zasady (System kolana: trzy poziomy; sauna: protokół), dziennik sesji.

### 9.2. Statystyki

Liczba treningów od Dnia zero i „n tygodni z rzędu”; objętość tygodniowa jako słupki na horyzoncie z suwakiem; fakty: Objętość, Serie, Czas łącznie, Średnio na trening. Niżej: Czas tygodniowo; Serie na grupę mięśni (7 lub 28 dni) z mapą; Postęp ćwiczenia (wybór, krzywa szacowanego 1RM, tabela sesji); Rekordy (tabela).

### 9.3. Historia

Dzień po dniu jako panorama: wykonane serie na tle planu. Fakty: Największa objętość, Najwięcej serii, Najdłuższy trening. Lista sesji z ćwiczeniami i seriami w jednym zapisie, „Pokaż starsze”.

### 9.4. Musi zostać

Serie opcjonalne poza fazą (do 10, `opt: true`); „kopiuj poprzednią serię”; pasek przerwy z +30 s i „Pomiń”, sygnał raz, stan wspólny z `ui/live.js`; stoper sesji z limitem 600 min i komunikatem oraz ręcznym wpisem minut; `badNum` (nieczytelna liczba nie nadpisuje zapisu); kolejka zapisu; punktowe `refresh(exId)`; podsumowanie „Sesja ukończona”; dni szczególne: dwie sauny,
basen 55 min, Dzień zero, dni wolne (12.12, 24.12), przed planem i po nim; przejście do ćwiczenia; okna System kolana i Sauna; znaczniki dziennika w Historii; wszystkie pola dziennika z walidacją (`train.detail`, jeden dokument na dzień).

## 10. Etap 3 — Zapasy

Moduł `zapasy` (`src/modules/zapasy.js`, obliczenia `src/core/calc/inventory.js`). Wzór: `prototyp/src/dieta.js` (`zapasy`, `zakupy`); zrzuty `zapasy-*`.

### 10.1. Stany

- **Liczba:** ile pozycji do kupienia, identyfikacja: „Zakupy czw 14.01, 15:30–16:00”, „za 2 dni”. Gdy nic nie trzeba: „0 do kupienia”, zdanie „Wystarczy do następnych zakupów”.
- **Wykres:** każda pozycja to pozioma linia, długość = dni zapasu (skala do 28 dni), posortowane od najkrótszej; pionowe linie to kolejne zakupy. Co kończy się przed pierwszą linią, świeci mocniej. Suwak po dniach: „Dziś kończy się 5: …”.
- **Przycisk główny:** „Lista zakupów”.
- **Fakty:** Pilne, Średnie, W normie, Brak teraz, Braki przed zakupami.
- **Pozycja w jednym wierszu:** nazwa, stan z jednostką (pole do edycji), pasek dni z kreską zakupów, „do śr 20.01” albo „brak od 10.01”, znak ostrzeżenia, gdy skończy się przed zakupami, przycisk „+1 opakowanie”. Rozwijane: wykres 14 dni wstecz i 14 naprzód, zużycie, opakowanie, limit, notatka, ±porcja, przechowywanie (link tylko przy identycznej nazwie), edycja i usuwanie własnych pozycji.
- **Lista:** pierwsze 18, potem „Pokaż pozostałe: n”. Szukanie, kategorie, stan, sortowanie. **Pierwszy produkt musi być widoczny najpóźniej na drugim ekranie telefonu** (dziś 1,6 ekranu i 208 px na pozycję; cel: do 72 px na pozycję).

### 10.2. Zakupy

- Obecne okno staje się w „Horyzoncie” pełnym ekranem (`#/zapasy?a=zakupy` działa dalej). Liczba: „3 z 27 w koszyku”. Wykres: wieże = opakowania według pozycji, zapalone po odhaczeniu.
- Lista według kategorii: kafel, nazwa, „masz 35 g, tylko na dziś”, „2 × 300 g”, „na 14 dni”, ostrzeżenie „zabraknie przed zakupami”. Ilość można zmienić.
- Przyklejony dół: „Kupione, dodaj do stanów (3)” z „Cofnij”. Dalej: Kopiuj listę, Do Przypomnień, Odznacz wszystko, Dodaj wszystkie, Wróć do zapasów.

### 10.3. Musi zostać

Osiem działań (Zakupy, Dodaj, Paragon, Cofnij, Historia, Raport, Kopia, Korekta zużycia dnia), operacje zbiorcze („Zeruj stany”, „Fabryczna lista”), import paragonu z podglądem i nieznanymi pozycjami, historia 120 wpisów z przywracaniem, „Cofnij” przez `lastOperation` i `undoOperation`, `manyOp` ze wspólnym `op`, ochrona pustego i błędnego pola „Stan”, tekst „Stan = koniec dzisiejszego dnia”,
odhaczenia listy jako `setting` `zapasy.shop:…`, parametry `a`, `s`, `q`, odświeżanie punktowe `refresh(prods)`, odliczenie końca slotu zakupów. Rzadsze działania zbierz w jednym rozwijanym „Więcej działań”, nie usuwaj żadnego.

**Przy okazji (dane do decyzji użytkownika, nie rób bez zgody):** data ważności produktów to nowy typ danych.

## 11. Etap 3 — tryb skupienia

Trzy ekrany: nauka (`study_focus.js`), trening (`trening_focus.js`), gotowanie (`mealprep.js`, `v=fokus`); wspólne `src/ui/focus.js`. Wzór: `prototyp/src/skupienie.js`; zrzuty `skupienie-*`.

- **Zasada:** blok jest małym dniem. Każda minuta to jedna wieża (wysokości po sinusoidzie, 16–100%), światło przesuwa się nad nimi, minione są zapalone.
- **Nauka:** góra: zamknij, „MPW, blok B”, stan („w toku”, „dziś, później”, „wykonany”), stojak (od etapu 4). Czas `52:14` cyframi o stałej szerokości, pod wykresem godziny bloku. Temat, „Blok wykonany” (albo „Wykonany, cofnij”), „Start 41 min”, „Pauza”, „Wznów”. Obok: tryb, liczba stron, **pełne czytanie dużym pismem**, zadania, szczegóły. Dół: wszystkie bloki dnia ze stanem i „Potem C: …”.
- **Trening:** panorama sesji: wieża = ćwiczenie, piętro = seria. Nazwa ćwiczenia, „Seria 2 z 3, ćwiczenie 4 z 6”, ciężar i powtórzenia dużą cyfrą z krokami ± (2,5 kg, dla hantli i ćwiczeń bokiem 1 kg; 1 powt.), RIR 0–4. „Seria wykonana”. Po niej przerwa: ten sam rysunek minut, „1:12 przerwy z 90 s”, „+30 s”, „Pomiń przerwę”. Obok: plan, pięć wskazówek techniki, lista ćwiczeń.
- **Gotowanie:** wieże = kroki karty; krok dużym pismem, minutnik, gdy krok ma minuty, „Krok wykonany”, „Następnie …”.
- **Puste stany:** „Dziś nie ma już bloków nauki”, „Wszystkie serie wykonane” (z podsumowaniem sesji), „Dziś bez ćwiczeń siłowych”.

**Musi zostać:** minutnik idzie dalej po wyjściu z widoku i po odświeżeniu; klawiatura (Esc, Enter, strzałki); przesunięcie w bok z odpowiednikiem w przyciskach; blokada wygaszania (`wakelock.js`); sygnał raz; szkic ciężaru zapisywany po 900 ms; wartości podpowiedziane szare do zatwierdzenia; ogłoszenia dla czytnika; okno techniki; poprzedni i następny
blok lub seria; ekran „Sesja ukończona”; klucze minutników (`study|id|nr`) wspólne z listą.

**Uwaga o minutach:** w skupieniu czas może być największą liczbą, bo to jego jedyne zadanie. W pozostałych miejscach nie (§3.3).

## 12. Etap 4

Wzór: `prototyp/src/tydzien.js`, `rok.js`, `stojak.js`, `sylwetka.js`, `sceny.js`, `horyzont.js`, znaki w `kit.js`; zrzuty `tydzien`, `rok`, `stojak`. Skale w „Dziś” stają się: Teraz, Dzień, Tydzień, **Rok** (Miesiąc przechodzi do Kalendarza, §13).

### 12.1. Tydzień (`#/dzis?v=tydzien&d=…`)

- Nagłówek: „pn 11.01 – nd 17.01”, łuki Bloki MPW, Bloki CFA, Serie (wykonane z zaplanowanych, godziny, liczba treningów), suma godzin pracy dyplomowej i studiów. Tło: ciche niebo.
- Siedem sylwetek dnia (`silhouette`) jedna pod drugą na wspólnej osi 06:45–24:00 z podpisami 9, 12, 15, 18, 21, więc godziny zgadzają się w pionie. Wysokości wież: nauka, praca dyplomowa, studia i egzamin 100, trening 82, praca zawodowa 62, posiłki i zakupy 40, sen 30, dom i czas własny 14.
- Obok lub pod sylwetką fakty: bloki i czas, strony i pytania, studia lub święto, ćwiczenia i serie, kcal, zakupy z godziną, arkusz. Dzisiejszy dzień w świetle. Kliknięcie dnia otwiera skalę Dzień.
- Musi zostać: przejście o tydzień w granicach planu, podsumowanie tygodnia (`weekSummary`), wydruk.

### 12.2. Rok (nowy widok, `#/dzis?v=rok`)

- 58 tygodni planu (23.11.2026–31.12.2027) jako słupki na horyzoncie: godziny MPW, CFA, pracy dyplomowej, studiów i treningu ułożone jedna na drugiej. Maszty ze światłem: egzamin MPW 20.03, egzamin CFA 13.05, obrona 21.06. Niebo nad każdym tygodniem to prawdziwe niebo środy o 17:00, więc widać zimę, lato i zimę.
- Suwak po tygodniach: zakres dat, godziny każdej dziedziny i razem, studia i święta w tym tygodniu. Pod spodem „Przed Tobą”: egzaminy, obrona, zjazdy, fazy treningu, arkusze, z „za n dni”.
- Obliczenia: raz na sesję, w pamięci modułu (404 dni przez `resolveDay`); zmierz czas na telefonie, a w razie potrzeby licz tygodniami w `requestIdleCallback`. Sumy przenieś do `calc/week.js` z testem.

### 12.3. Stojak (nowy ekran, `#/stojak`)

- Telefon poziomo na ładowarce: niebo i sylwetka całego dnia w tle, wielka godzina, „do 17:33, zostało 41 min”, bieżące zajęcie ze szczegółami: strony i akt; ćwiczenie, seria, plan, przerwa; krok przygotowania; skład posiłku. Na górze data i „potem 18:05 Trening”. Przycisk zamknięcia.
- Nic się nie odhacza. Ekran nie gaśnie (`wakelock.js`). Odświeżanie z zegarem aplikacji, bez własnych animacji. W pionie: ten sam układ w jednej kolumnie i podpowiedź „Obróć telefon”.
- Wejście: ikona w skupieniu, polecenie w palecie ⌘K, pozycja w „Więcej”. Strona poza rejestrem modułów, jak `#/ustawienia` (`PAGES` w `app.js`).
- Widżetów, Dynamic Island i ekranu blokady aplikacja z przeglądarki mieć nie może — nie obiecuj ich.

### 12.4. Ikony

Własne znaki modułów stoją na wspólnej linii `M3 18.5h18`, siatka 24 px, kreska 1,7, zaokrąglone końce (`Z` i `znak` w `kit.js`). Znaki sterujące bez linii. Dodaj je w `tools/icons.mjs` jako drugi zestaw, `icon()` wybiera zestaw według stylu; nazwy i rozmiary bez zmian, żeby nie ruszać modułów. Tylko w „Horyzoncie”.

### 12.5. Przejścia

Kurtyna i wschód według §4.6. Zamiast `startViewTransition` na trasach (zakaz lintera, D-110) zwykły element `aria-hidden` z animacją CSS, usuwany po 700 ms. Zapłon: klasa na ułamek sekundy po odhaczeniu. Nowy wiersz „Ruch: pełny / spokojny” w Ustawieniach (`prefs.js`, per urządzenie). Test: przy ograniczeniu ruchu i w `document.hidden` brak elementu kurtyny, po przejściu brak śladów w DOM.

## 13. Etap 5

Dla każdego modułu: nagłówek z jedną liczbą, dane na horyzoncie, wiersze zamiast kart, komplet obecnych funkcji. Najpierw spisz funkcje obecnego pliku, dopiero potem pisz widok.

| Moduł i wzór | Liczba i wykres nagłówka | Treść | Musi zostać |
|---|---|---|---|
| **Dieta** `dieta.js` / `dieta-posilki` | kcal dnia; kolumna na każdy posiłek z podziałem białko, węglowodany, tłuszcz; światło przy bieżącym lub następnym | następny posiłek (nazwa, godzina, kcal, skład); fakty B, W, T z udziałem energii; posiłki z gramami i ostrzeżeniem o stanie; Składniki na wyczerpaniu; Różnice między fazami; Zamienniki; Przyprawy | podgląd faz i typu dnia, dni bez diety, wydruk, teksty źródłowe co do znaku |
| **Suplementacja** `dieta.js` (`suplementy`) / `suplementacja` | „3 z 9 dawek”; kolumna na każdą porę | „Przyjmij 17:00” z listą; każda pora: „Przyjęte wszystkie”, „Cofnij całą porę”; Regularność 28 dni; Na ile wystarczy (60 dni); Wszystkie preparaty | dawki prywatne z pliku, terminy i odstępy, kolory preparatów `--sp-*`, liczenie zapasu. Popraw odstęp przed przecinkiem w „Nieprzyjęte: 07:00 , 09:00” |
| **Meal Prep** `dieta.js` (`mealprep`), `kroki.js` / `mealprep` | „4 z 21 kroków”; kolumna na kartę | karty Rano, Popołudnie, Wieczór; krok = kafel z numerem i minutnikiem; notatki bezpieczeństwa; Składniki na jutro; Sprzęt i testy; Dlaczego tak | tryb gotowania, testy (`prep.test`), klucze `prepKey`, fragmenty prywatne `{private:n}`, wieczór według planu jutra |
| **Pielęgnacja** `pielegnacja.js` / `pielegnacja` | „2 z 8 kroków”; kolumna na porę | widoki Dzień, Tydzień (siatka kroków), Produkty, Plan; krok z produktem, uwagą, ostrzeżeniem i odczekaniem; Zmiany w planie, 14 dni | tryb rutyny, edycja i import planu, `care.def`, `care.done`. **Treść planu tylko w danych użytkownika; w testach wyłącznie `synthetic_care_plan()`** |
| **Kalendarz** `kalendarz.js` / `kalendarz` | miesiąc jako siatka; pole dnia = wieże dziedzin (okno = blok lub ćwiczenie) na niebie o 17:00 | sumy miesiąca jako legenda i filtr; pod siatką wybrany dzień: sylwetka, fakty, wiersze, „Cały plan” | granice planu, święta, studia, egzaminy, zakupy, eksport `.ics` tam, gdzie jest dziś |
| **Bezpieczeństwo** `wiedza.js` / `bezpieczenstwo` | liczba produktów; termometr od −18 do 75°C z pięcioma progami | Limity (karty z czasem na wspólnej skali logarytmicznej i poziomem dowodów), Tabela, Poradnik; szukanie z podpowiedzią najbliższych | wszystkie kolumny i oznaczenia źródeł, filtr kategorii i miejsca, dane wczytywane przez `loadModuleData` |
| **Rekompozycja** `wiedza.js`, `tablice.js` / `rekompozycja` | faza; kalorie dzień po dniu z podziałem na fazy | spis sekcji i treść; tabele jako przyrządy (harmonogram, jadłospis, ćwiczenia, światła, porównania) — **każda wartość ze źródła zostaje** | szukanie w całym planie, sekcje z pakietu prywatnego, decyzje użytkownika, numery i odsyłacze |
| **Dane** `wiecej.js` (`dane`) / `dane` | liczba zdarzeń; zapisy dzień po dniu | dziennik według rodzaju i wszystkie obecne sekcje w nowych wierszach | chmura, plik, kopie, przywracanie, aktualizacja za zgodą, kontrola stanów, `.ics`, pliki prywatne, diagnostyka, dziennik błędów. Bez zmian w logice — tu ryzyko jest największe, rób na końcu z `e2e:sync` i `e2e:cloud` |
| **Więcej** `wiecej.js`, `sceny.js` / `wiecej` | — | pola modułów z bieżącą wartością i małym rysunkiem: kapsułki dawek, promienie zapasów, termometr, teren faz | wszystkie wejścia i kolejność grup |
| **Ustawienia** `wiecej.js` (`ustawienia`) / `ustawienia` | — | motyw z żywym podglądem sylwetki; styl; rozmiar tekstu, odstępy, ruch, sygnał, dźwięk odhaczania, ekran startowy, dolny pasek (trzy miejsca) | wszystkie obecne opcje, karty w „Dziś”, wersja aplikacji |

## 14. Po etapie 5

1. Zapytaj użytkownika, czy styl „Poprzedni” może zniknąć. Bez wyraźnej zgody zostaje.
2. Po zgodzie: usuń warstwy `legacy` i `instrument`, przenosząc z nich to, z czego „Horyzont” korzysta, przełącznik stylu, fonty Inter, widoki `render…` bez `Hz` i tryb `LOOK` w testach. Rób to modułami, za każdym razem ze strażnikiem wizualnym „Horyzontu” (0 różnic).
3. Przywróć niższe budżety (§15.3). Stan przed „Horyzontem”: arkusz 230 KB, jeden plik 1900 KB.
4. Uaktualnij `manifest.webmanifest`, obrazy startowe iOS (`python3 tools/splash.py`, tło `#050508`) i `REDESIGN-SPEC.md`.

## 15. Testy, budżety, kontrola wyglądu

### 15.1. Styl w testach

`tests/e2e/look.py` wybiera styl zmienną `LOOK`:

| `LOOK` | Znaczenie | Używa |
|---|---|---|
| brak, `instrument` | wszystko w stylu „Poprzedni” | `npm run e2e` i pozostałe zestawy |
| `moduly` | moduły w „Horyzoncie”, tylko `#/dzis` w poprzednim układzie | `npm run e2e:moduly` — te same ok. 1600 kontroli co `e2e` |
| `horyzont` | wszystko w „Horyzoncie” | trening, WebKit, budżety |

„Dziś” w „Horyzoncie” ma własny zestaw `horyzont_dzis.py`, bo ma inny układ. Miejsca, gdzie style celowo się różnią, rozdziela `look.HZ` w `e2e.py`.

**Zasada dla etapów 3–5:** element, który robi to samo co dotąd, zachowuje klasę używaną przez testy (`.cfa-row`, `.set-toggle`, `.inv-item`, `.prep-list`, pełna lista w `REDESIGN-TESTING.md` §3) obok nowych klas `hz-…`. Dzięki temu `LOOK=moduly` dalej sprawdza działanie. Gdy układ naprawdę się różni, rozdziel kontrolę
przez `look.HZ` i dodaj równoważną. Nigdy nie usuwaj kontroli bez odpowiednika.

Nowy zestaw `tests/e2e/horyzont_moduly.py` (jak `horyzont_dzis.py`, części wybierane argumentem): zapisy z nowych widoków porównane z plikami planu, suwaki wykresów z klawiatury i dotyku, pierwszy produkt i pierwszy blok na wymaganym ekranie, brak zawijania na 375 px, kontrast z pikseli, `webkit`. Dodaj go do `npm run e2e:horyzont` i do `REDESIGN-TESTING.md`.

### 15.2. Kolejność kontroli

```bash
npm run lint && npm run typecheck && npm test && npm run build
npm run e2e && npm run e2e:moduly          # oba style
npm run a11y                               # oba style, 390 i 1280 px, jasny i ciemny
npm run e2e:horyzont                       # przełącznik, kontrast z pikseli, „Dziś”
npm run e2e:trening && LOOK=horyzont npm run e2e:trening
npm run e2e:webkit && LOOK=horyzont npm run e2e:webkit
npm run e2e:sync && npm run e2e:cloud      # przebudowują dist/ — uruchamiaj osobno
npm run build && npm run budget            # zawsze samotnie, inaczej mierzy obciążenie maszyny
npm run pdf:smoke && node tools/verify/plan_check.mjs && node tools/verify/day_check.mjs
tools/visual/ci.sh origin/main /tmp/wizualny   # styl „Poprzedni”: 0 różnic; „Horyzont” (-hz): tylko zmiany zamierzone
```

W trakcie pracy wystarczy budowa, testy jednostkowe i część dotycząca modułu. Pełny przebieg przed każdym zakończeniem etapu. Zrzuty przeglądaj na 375, 390, 1280 i 1440 px w obu motywach, obok zrzutów wzorcowych. Oglądaj też godziny graniczne: 06:50, 12:00, 16:52, 20:00, 23:30, dzień wolny, studia, egzamin, dzień poza planem.

### 15.3. Budżety (`tests/e2e/budget.py`)

Dziś: arkusz 302 z 330 KB, jeden plik 2199 z 2260 KB, JS do 1400 KB (340 KB gzip). Etap 3 przekroczy arkusz i jeden plik. Limit podnieś świadomie, o tyle, ile potrzeba, i zapisz powód w raporcie. Start przy 50 tys. zdarzeń i czas reakcji nie mogą się pogorszyć.

## 16. Praca na gałęzi, publikacja, dokumentacja

- Gałąź robocza to ta, którą wskazuje sesja. Commit i push po każdym kamieniu milowym, gdy budowa i testy jednostkowe przechodzą. Opis po polsku: „D-128: etap 3 „Horyzontu” — Nauka”. Zmiana wyglądu **nie może** mieć linii `[wygląd bez zmian]`.
- **Publikacja** tylko po słowie „Publikuj”: `git fetch origin main`, sprawdź, że `main` jest przodkiem, `git push origin <commit>:main`. Workflow „Publikacja 2027” uruchamia wszystkie testy (ok. 45 min) i publikuje na https://clip57.github.io/2027/. Sprawdź wynik i zapisz commit w dokumentach.
- Użytkownik po publikacji zobaczy przycisk „Nowa wersja — odśwież”. Aplikacja nigdy nie przeładowuje się sama. iPhone ma dwie osobne kopie: Safari i ikonę na ekranie początkowym.
- **Dokumenty po etapie:** `RAPORT_D1xx.md` (zakres, co się zmieniło na telefonie i komputerze, budowa, wyniki testów, ograniczenia), wpis w `DECYZJE_2027.md`, `HISTORIA_STANU.md`, `REDESIGN-STATUS.md`, `REDESIGN-DECISIONS.md`, `REDESIGN-TESTING.md`, `PRZEKAZANIE.md`, akapit „Stan” w `CLAUDE.md` i §2 tego pliku.
- **Raport dla użytkownika:** po polsku, krótko, najpierw co się zmieniło na ekranie, potem wyniki testów i czego nie sprawdzono. Nie pisz, że coś działa na iPhonie, jeśli sprawdzał to tylko silnik Safari na komputerze.
- **Zatrzymaj się i zapytaj**, gdy potrzebujesz: zmiany modelu danych lub synchronizacji, usunięcia funkcji, zmiany treści planu, nowych typów danych, publikacji. O wygląd nie pytaj — decyduj.

## 17. Pułapki

| Pułapka | Co robić |
|---|---|
| Element na niebie dostaje barwy strony zamiast sceny | scena nadpisuje tokeny (`--text`, `--surface`, …); nowy pojemnik umieść wewnątrz `.hz-scene` albo powtórz tę listę |
| Rampa nie działa na elemencie | brak `data-domain` na nim samym (§4.3) |
| Schodki w przejściach | ziarno `--grain-on`, mieszanie `in oklab` przez `blend()` i `--mix` |
| axe zgłasza kontrast na gradiencie albo nie widzi błędu | licz z pikseli (`horyzont.py kontrast-390`) |
| Wieże w SVG z `preserveAspectRatio="none"` zniekształcają kreski i teksty | teksty poza SVG, kreski jako prostokąty, `vector-effect: non-scaling-stroke` |
| Suwak blokuje przewijanie strony | `touch-action: pan-y` i reakcja tylko na ruch poziomy |
| Przycisk nakładki nie przyjmuje dotknięć | sprawdź `pointer-events` rodzica (tak było z „Cofnij”) |
| Odświeżenie przenosi fokus lub przewinięcie | `region`, `swap`, `holdFocus` z `ui/patch.js`, nie pełne `ctx.rerender()` |
| Test przechodzi tylko w pustym profilu | dane syntetyczne z `fixtures.py`, jawna data i zegar |
| Budżet nie przechodzi mimo małej zmiany | inne testy działały równolegle |
| `npm run build` skasował prototyp z `dist/` | zbuduj prototyp ponownie, po aplikacji |
| W pliku `file://` odczyt `localStorage` na początku przeładowanej strony bywa pusty | w skryptach testowych zapisuj tylko przy zmianie (`look.py`) |
| Dni przed 23.11.2026 i po 31.12.2027 | brak planu: zawsze sprawdź `inPlan` i `outside` |
| Praca zawodowa dopiero od 01.02.2027, święta i zjazdy zmieniają dzień | plan dnia tylko przez `resolveDay` i `dayPoints` |

Reszta: `docs/PULAPKI.md`.

## 18. Otwarte sprawy i pomysły na później

- **Do decyzji użytkownika (nowe typy danych):** zapisywanie pominiętych dawek, powtórki wpisów z dziennika błędów, data ważności produktów. Nie zaczynaj bez zgody.
- **Praca dyplomowa — wariant wcześniejszego terminu oddania** jest odłożony przez użytkownika („Zostaw na razie ten temat”). Nie ruszaj planu pisania.
- **Górny pasek** pokazuje „Za chwilę synchronizacja” także bez skonfigurowanej chmury — do poprawy przy etapie 5 („Dane”).
- **Niesprawdzone na prawdziwym iPhonie i MacBooku.** Poproś użytkownika o zrzut, gdy coś zależy od urządzenia.
- **Pomysły z audytu, bez zobowiązań:** linia „teraz” jaśniejsza niż biel dzięki obrazom HDR w Safari; plakat całego roku z generatora PDF; dzień w jednym zdaniu z samych liczb, które aplikacja już ma.

**Pomiary z audytu, do których porównuj wynik** (telefon, przed zmianami): 70 ramek w „Dziś”; ile ekranów do treści: plan dnia 3,7, pierwsza seria 2,4, bloki MPW 1,8, pierwszy produkt 1,6, pierwszy posiłek 1,2; 24 rozmiary pisma; 39 wyglądów przycisku. Cel: treść na pierwszym ekranie, najwyżej 9 rozmiarów pisma, jeden przycisk główny.

## 19. Słownik: prototyp i aplikacja

Prototyp ma polskie nazwy, aplikacja angielskie. Nie przenoś nazw z prototypu do kodu aplikacji.

| Prototyp | Aplikacja | Co to |
|---|---|---|
| `data-dz` = `mpw`, `cfa`, `tre`, `jed`, `daw`, `pra`, `stu`, `egz`, `sen`, `dom`/`wol`/`wor`/`neu` | `data-domain` = `mpw`, `cfa`, `train`, `diet`/`prep`, `care`, `thesis`, `studies`, `exam`, `regen`, `home` | dziedzina |
| `pole()` | `head()` (§7.2) | nagłówek modułu |
| `badacz()` | `probe()` (§7.3) | wykres jako suwak |
| `okno()`, `krzywa()`, `pasek()` | `scene()`, `hill()`, `bar()` | wykresy w treści |
| `kafel()`, `ikona()` | `tile()`, `iconTile()` | odhaczenie |
| `guzik()`, `okragly()` | `btn()`/`link()`, `roundBtn()`/`roundLink()` | przyciski |
| `rozwin()`, `wiersze()` | `more()`, `facts()` | rozwijanie, lista faktów |
| `sylwetka()` | `silhouette()` | mała linia dnia |
| `dzien(date)`, `terazPunkt()` | `dayPoints(resolveDay(date))`, `pointNow()` | punkty dnia |
| `czytanie()`, `szczegoly()` | `reading()`, `details()` | treść bloku |
| `serieRys()`, `tarcze()` | `setsGauge()`, `dials()` | przyrządy treningu |
| `skalaStron()`, `skalaArkusza()` | `pageRuler()`, `testRuler()` | miejsce w źródle |
| `widmo()`, `luk()`, `komorki()` | `spectrum()`, `arc()`, `cells()` | posiłek, postęp |
| `niebo()`, `slonce()` | `skyColors()`, `sunAlt()` | niebo |
| `ctx.flash(txt, cofnij)` | `ctx.flash()` | komunikat z „Cofnij” |
| `.mp`, `.sc`, `.mp-zi`, `.is-kurt` | klasy `hz-…` | bez przenoszenia nazw |
| `--tlo`, `--tek`, `--k`, `--pod`, `--f` | `--bg`, `--text`, rampa dziedziny, `under`, `light` | zmienne |
