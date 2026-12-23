# Raport D-127: „Horyzont” stylem domyślnym i dokument przejęcia (22.12.2026)

Decyzja użytkownika: „Tak, ustaw jako domyślny. Zanim zaczniesz etap 3 to jeszcze ustal dla nowego konta (…) wszystkie założenia wdrożenia (…). Zapisz ten plik w githubie.”

## 1. Co się zmieniło w aplikacji

- Po aktualizacji urządzenie, na którym nikt nie wybierał stylu, pokazuje „Horyzont”: nowe „Dziś” z linią czasu i niebem, dolny pasek z kapsułą, nowe kolory i pismo we wszystkich modułach.
- Ustawienia → Wygląd → Styl: „Horyzont” albo „Poprzedni”. Zapisany wybór „Poprzedni” zostaje uszanowany. Wybór dotyczy jednego urządzenia i nie jest synchronizowany.
- Kolor paska przeglądarki i ekranu startowego (manifest) zgadza się z tłem „Horyzontu” (`#050508`).
- Układ modułów poza „Dziś” jest jeszcze stary — zmienią go etapy 3–5.

Dane, zdarzenia, synchronizacja, plan i treść bez zmian. Styl „Poprzedni” bez zmian poza podpisem wiersza „Styl” w Ustawieniach.

## 2. Dokument przejęcia

| Plik | Zawartość |
|---|---|
| `docs/HORYZONT.md` | decyzje i uwagi użytkownika (dosłownie), zasady wyglądu, stan kodu, dokładny opis każdego ekranu etapów 3–5 z listą „Musi zostać”, testy, budżety, publikacja, pułapki, słownik nazw |
| `docs/horyzont/prototyp/` | źródła zaakceptowanego prototypu do uruchomienia, z opisem plików i adresów |
| `docs/horyzont/wzory/` | zrzuty wzorcowe 36 ekranów (telefon i komputer, wybrane także w jasnym motywie) |

Repozytorium jest publiczne. Prototyp ma przykładowe odhaczenia, a pielęgnacja teksty zastępcze; dawek prywatnych, planu pielęgnacji i danych osobowych w nim nie ma.

## 3. Testy w obu stylach

- `tests/e2e/look.py` wybiera styl zmienną `LOOK`. Dotychczasowe zestawy działają w stylu „Poprzedni”, a `npm run e2e:moduly` powtarza kontrole modułów w „Horyzoncie”.
- CI: nowe zadanie `horyzont` (E2E modułów i Trening), WebKit i strażnik wizualny w obu stylach.
- Celowe różnice, które testy rozróżniają: brak wyboru akcentu w „Horyzoncie”, kapsuła zamiast pigułki ze slotem na telefonie, jedna pozycja „Nauka” zamiast MPW i CFA, pasek na całą szerokość.

## 4. Kontrole

Przebieg „Testy 2027” dla `a73d0ae` (22.12.2026) i domknięcie na gałęzi `claude/zen-albattani-fasqg4` (23.12.2026):

| Zestaw | Wynik |
|---|---|
| Lint, typy, jednostkowe, kontrola planu, budowa, dokumenty PDF | zaliczone |
| E2E w stylu „Poprzedni”, dostępność, „Horyzont”, Trening, synchronizacja, chmura | zaliczone |
| Zadania `horyzont`, `webkit`, `wizualny` | zaliczone |
| Budżety wydajności | w `a73d0ae` niezaliczone: test czekał na nagłówek „Plan dnia” (`.dz-plan-h`), którego nie ma w nowym „Dziś”; po poprawce testu (`READY` w `budget.py`) 9 / 9 — start 180 ms, przy 50 tys. zdarzeń 1,9 s, arkusz 302 KB, jeden plik 2199 KB |

Zrzuty wzorcowe (`docs/horyzont/wzory/`, 90 plików) nie trafiły do pierwszej wersji — odtworzone 23.12.2026 z prototypu (`zrzuty.py`).

## 5. Ograniczenia

- Niesprawdzone na prawdziwym iPhonie i MacBooku.
- Obrazy startowe iOS mają jeszcze poprzedni odcień tła (`#090a0d`); różnica jest prawie niewidoczna, wymiana przy etapie 4.

## 6. Co dalej

Etap 3 (`docs/HORYZONT.md` §7–§11, tylko w „Horyzoncie”) — wstrzymany przez użytkownika 22.12.2026, **wznowiony na jego polecenie 23.12.2026** (D-128, od Nauki). Od 20.02 do 20.03.2027 bez zmian układu.
