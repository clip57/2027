# Raport D-132: nowe plany CFA i MPW (wersja 5) i Praca dyplomowa w menu (24.12.2026)

Polecenie użytkownika z 24.12.2026: wgrać nowe plany CFA i MPW oraz dać pracy dyplomowej własne miejsce w menu, na przykład kosztem Bezpieczeństwa żywności.

## 1. Plany nauki

| | D-123 | D-132 |
|---|---|---|
| CFA | 396 bloków, 125 dni, od 19.12.2026 | **374 bloki, 118 dni, 25.12.2026–12.05.2027** |
| MPW | 394 bloki, 88 dni, od 20.12.2026 | **393 bloki, 84 dni, 24.12.2026–19.03.2027** |
| Razem | 790 bloków, 700 h 3 min | **767 bloków, 679 h 44 min** |
| Próbne egzaminy CFA | 01.05, 08.05 | **18.04** (bezpłatny), **01.05 i 08.05** (oficjalne) |
| Arkusze MPW | 21.02, 27.02, 06.03, 13.03, 17.03 | te same dni; **06.03 i 13.03 od 11:20** (było 13:30) |

- Egzaminy, studia, praca, dni bez treningu i plan pisania pracy dyplomowej bez zmian. Skrypt `tools/extract/plan_d132.py` przerywa działanie, gdy blok nauki wchodzi na pisanie, studia, egzamin albo godziny pracy; takich kolizji nie ma.
- **Odhaczenia zaczynają się od zera**, bo numery bloków oznaczają teraz co innego. Dawne odhaczenia zostają w dzienniku zdarzeń, ale się nie liczą (`CFA_PLAN_VERSION` 18, `MPW_PLAN_VERSION` 3). Error logi bez zmian.
- W planie dnia zmieniły się tylko notatki: święta 24–27.12 i 01.01 (godziny bloków) oraz 06.03 i 13.03 (godzina arkusza).
- W dni arkusza 06.03 i 13.03 przerwa na lunch 13:13–13:30 wypada między drugą a trzecią częścią. Tak jest w pliku użytkownika.

## 2. Co widać przy bloku

- **Źródła:** blok z kilkoma aktami ma osobny wiersz na każdy, ze swoimi stronami. Nazwy plików zniknęły z opisów, zostały w odnośnikach do materiałów.
- **„Co czytasz”:** strony z numerami artykułów albo tematem.
- **Pytania:** lista zadań z tomem, stroną i miejscem rozwiązań; przy MPW numery pytań z arkuszy KNF.
- **Klucz odpowiedzi MPW** jest zwinięty („Pokaż odpowiedzi”).
- **Waga działu na egzaminie CFA** i tryb POWTÓRKA. Zadania i kazusy liczone osobno od pytań.

## 3. Praca dyplomowa w menu

- Nowy moduł `praca`, adres `#/praca`, w grupie „Nauka” (komputer) i w „Więcej” (telefon), skrót `g y`. Dawny adres `#/mpw?v=praca` działa dalej. Widok w obu stylach, tylko do odczytu, bez zapisów.
- **Bezpieczeństwo żywności** nie ma już pozycji w panelu bocznym (`side: false` w rejestrze). Treść i adresy bez zmian; wejście z Diety, Zapasów, „Więcej” i wyszukiwarki.

### Poprawka wyglądu przy okazji

Na szerokim oknie poświata „dziś” w nagłówku CFA zachodziła w pierwszych dniach planu na słowo „dni” (kontrast 2,03 przy progu 4,5). Poświata zaczyna się teraz wąska i rośnie z postępem dni, a słowo „dni” jest grubsze. Tylko „Horyzont”, tylko CFA.

## 4. Pliki

Dane: `cfa.json`, `mpw.json`, `week.json` (tylko notatki). Kod: `block-read.js`, `plan-split.js`, `validate.js` (wersje planów), `calc/mpw.js`, `resolver.js`, `registry.js`, `praca.js`, `app.js`, widoki Nauki i „Dziś”, `search.js`, ikona `pen-line`, kolor `--thesis`. Bez zmian typów zdarzeń, `reduce()`, bazy i formatu synchronizacji.

## 5. Testy

- Lint i typy bez błędów, 384 testy jednostkowe zaliczone, budowa bez błędów. Zrzuty menu, Pracy dyplomowej i bloków obejrzane w obu stylach, w jasnym i ciemnym motywie.
- Pełny zestaw w przeglądarce: 33 zestawy (E2E w obu stylach i obu wariantach budowy, dostępność, „Horyzont”, trening, dokumenty PDF, obie synchronizacje). 27 przeszło od razu, 6 po poprawkach. Pięć z nich miało jeszcze liczby albo strony starych planów, szósty wykrył nieczytelne „dni” w nagłówku CFA (§3).
- WebKit (Safari) w GitHub Actions: oba zadania zaliczone.
- Wydajność: start z pustym dziennikiem 250 ms, przy 50 tys. zdarzeń 2,0 s (limit 4 s; wersja opublikowana na tej samej maszynie też 2,0 s), reakcja na dotknięcie 31 ms, najwięcej 1108 węzłów na ekranie.

## 6. Ograniczenia

- Jeden plik `2027.html` urósł z 2,55 do 2,77 MB przez listy pytań i „Co czytasz”; budżet podniesiony z 2600 do 2825 KB. Wersja web doładowuje te teksty dopiero przy wejściu do Nauki.
- Stron podanych w planie nie porównano z książkami i ustawami, bo tych plików nie ma w repozytorium.
- W dniu mocka CFA na oknie ok. 1280 px dopisek „mock CFA” pod wykresem nie mieści się obok legendy. Ta sama informacja jest na liście dnia i w kalendarzu. Tak było już wcześniej.
