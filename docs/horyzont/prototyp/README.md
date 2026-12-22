# Prototyp „Horyzont 2027”

Wzór wyglądu dla etapów 3–5 przebudowy. Pełna instrukcja wdrożenia: `docs/HORYZONT.md`. To nie jest część aplikacji: budowa aplikacji, jej testy i publikacja z tego katalogu nie korzystają.

```bash
npm ci                                                             # raz, w katalogu głównym repozytorium
node docs/horyzont/prototyp/build.mjs [katalog]                    # domyślnie dist/prototyp
python3 -m http.server 8766 -d dist/prototyp                       # http://localhost:8766
python3 docs/horyzont/prototyp/zrzuty.py [strona] [cel] [filtr]    # zrzuty wzorcowe do docs/horyzont/wzory
```

`npm run build` czyści cały `dist/`, więc prototyp buduj po nim. Moduły `#app/…` to kod aplikacji (`src/` repozytorium): te same dane planu i te same obliczenia. Gdyby po przebudowie aplikacji prototyp przestał się budować,
użyj commitu, w którym go dodano (`docs/HORYZONT.md` §6). Nie dostosowuj aplikacji do prototypu.

**Dane przykładowe:** odhaczenia, ciężary, stany zapasów i wpisy błędów powstają w pamięci strony (`src/store.js`) i znikają po zamknięciu. Teksty pielęgnacji są zastępcze. Nie dodawaj tu prawdziwych danych użytkownika — repozytorium jest publiczne.

**Podgląd dowolnej chwili** (konsola przeglądarki): `__h.chwila('2027-01-12', '18:41', 'trening', { w: 'stat' })`. Motyw: `__h.ustawMotyw('light')`, `'dark'`, `'system'`.

| Adres | Ekran |
|---|---|
| `#/dzis`, `?s=dzien`, `?s=tydzien`, `?s=rok` | Teraz, Dzień, Tydzień, Rok |
| `#/nauka`, `?plan=cfa`, `?plan=pra`, `?w=zalegle`, `harmonogram`, `kalendarz`, `bledy`, `plan` | MPW, CFA, praca dyplomowa i widoki planu |
| `#/trening`, `?w=stat`, `?w=hist` | sesja, statystyki, historia |
| `#/dieta`, `?w=suplementy`, `?w=zapasy`, `?w=zapasy&s=zakupy`, `?w=mealprep` | posiłki, dawki, zapasy, lista zakupów, meal prep |
| `#/wiecej`, `?w=kalendarz`, `pielegnacja`, `rekompozycja`, `bezpieczenstwo`, `dane`, `ustawienia` | pozostałe moduły |
| `#/skupienie`, `?t=1`, `#/stojak` | tryb skupienia (nauka, trening), stojak |

| Pliki w `src/` | Zawartość |
|---|---|
| `main.js` | nawigacja, motyw, bieżąca chwila, ustawienia, przejścia między widokami, dolny pasek i kapsuła |
| `kit.js` | budowanie elementów, znaki (własne ikony), przyciski, kafel odhaczenia, rozwijanie, liczby i odmiana |
| `moduly.js` | nagłówek modułu `pole()`, suwak wykresu `badacz()`, małe okno `okno()`, krzywa, paski, szukanie, listy wyboru |
| `dzien.js`, `horyzont.js`, `sylwetka.js`, `sceny.js`, `przyrzady.js` | punkty dnia, niebo i słońce, linia dnia, małe sylwetki i rysunki, skale stron, serie, tarcze, widmo |
| `dzis.js`, `plyta.js`, `tydzien.js`, `rok.js`, `stojak.js`, `skupienie.js` | skale czasu i tryby pełnoekranowe |
| `nauka.js`, `odczyt.js`, `czesci.js`, `wiersz.js` | nauka i praca dyplomowa; odczyt stron, zakresów i zadań z planu |
| `trening.js`, `cwicz.js`, `serie.js` | sesja, parametry ćwiczeń, zapis serii |
| `dieta.js`, `kroki.js`, `zapas-skrot.js` | posiłki, suplementy, zapasy, zakupy, meal prep |
| `wiedza.js`, `tablice.js` | rekompozycja i bezpieczeństwo: tabele planu jako przyrządy |
| `kalendarz.js`, `pielegnacja.js`, `wiecej.js`, `spis.js`, `dzwiek.js` | pozostałe moduły, dane, ustawienia, dźwięki |
| `store.js`, `pokaz.js` | przykładowe zapisy w pamięci, gotowe chwile do podglądu |

| Pliki w `style/` | Zawartość |
|---|---|
| `arkusz.css` | kolejność arkuszy |
| `hor.css`, `moduly.css` | układ i typografia |
| `barwy.css` | kolory dziedzin, stany i znaki w obu motywach (w aplikacji: `src/ui/tokens.css`, sekcja D-125) |
| `swiatlo.css`, `tresc.css`, `widoki.css`, `ekran.css` | światło, przyrządy treści, widoki, komputer, ruch i ustawienia |
| `ziarno.png` | ziarno, dzięki któremu przejścia kolorów nie mają pasów |
