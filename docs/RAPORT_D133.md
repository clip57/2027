# Raport D-133: plany CFA i MPW w wersji 7 (25.12.2026)

Polecenie użytkownika: „Wgraj nowe wersje planów nauki cfa i mpw”.

- **Bez zmian:** liczba bloków (CFA 374, MPW 393), numery, daty, godziny, tryby, arkusze i mocki. Dlatego wersje planów w odhaczeniach zostają i odhaczenia liczą się dalej.
- **MPW:** poprawione strony do przeczytania w 49 blokach, nowe nazwy plików aktów, usunięte strony zbioru aktów, zmiany w przepisach dopisane do wskazówek, odnośniki do nowego folderu.
- **M283 (24.02.2027):** nowy temat „Zmiany w ustawach i dokończenie rozporządzenia 2017/565” i nowy zakres stron.
- **CFA:** zmieniona jedna wskazówka (blok C248).
- **Plan dnia:** te same godziny, w notatkach świąt tylko numer decyzji.

Skrypt: `tools/extract/plan_d133.py` — sprawdza układ bloków i przywraca pliki, gdy się różni. Kod aplikacji bez zmian. Testy z dawnymi stronami zaktualizowane; test stron zbioru aktów zastąpiony sprawdzeniem bloku z czterema aktami.

Ograniczenie: stron nie porównano z aktami, bo tych plików nie ma w repozytorium.
