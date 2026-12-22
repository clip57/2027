# Raport D-125: etap 1 „Horyzontu” — kolory, krój pisma, niebo i przełącznik stylu (22.12.2026)

Nowy styl działa **obok** obecnego. Domyślnie nic się nie zmienia; „Horyzont” włącza się w **Ustawienia → Wygląd → Styl**, osobno na każdym
urządzeniu, i w każdej chwili można wrócić. Układ ekranów, treść, dane, zapisy i synchronizacja bez zmian.

## 1. Co się zmienia po włączeniu

| Obszar | Obecny wygląd | „Horyzont” |
|---|---|---|
| Krój pisma | Inter i Inter Display | „Horyzont Sans” (podzbiór Mona Sans): jeden krój, trzy szerokości — tekst 100%, nagłówki 109%, duże liczby 115% |
| Tło nagłówka | poświata w kolorze modułu | niebo z linią horyzontu: „Dziś” — prawdziwe niebo nad Warszawą o tej godzinie, moduły — własne głębokie barwy |
| „Teraz” | podświetlony punkt | światło na horyzoncie w miejscu wynikającym z godziny (06:00 po lewej, północ po prawej) |
| Kolor | także w przyciskach (akcent) | tylko w danych i na niebie; przycisk główny biały na czarnym, w jasnym motywie odwrotnie |
| Postęp | pełny kolor | wykonane świeci coraz mocniej ku końcowi, reszta skali jest ciemna |
| Powierzchnie | grafitowe karty | ciemne szkło ze światłem na górnej krawędzi |
| Etykiety | wersaliki | zwykłe zdania |

Wiersz „Akcent” jest widoczny tylko w obecnym wyglądzie (w „Horyzoncie” nie ma czego zabarwić). Motyw, głęboka czerń, gęstość i rozmiar
tekstu działają w obu stylach.

## 2. Jak to jest zbudowane

- **Atrybut `data-look="horyzont"`** na `<html>`: ustawia go skrypt startowy w `index.html` (bez mignięcia) i `applyTheme()` w `prefs.js`.
  Pamięć urządzenia `p2027.look`; nieznana wartość = obecny wygląd. Poza dziennikiem zdarzeń i synchronizacją.
- **Tokeny** — `src/ui/tokens.css`, sekcja D-125: te same nazwy co dotąd (moduły bez zmian) oraz nowe: rampy światła `--g0…--g4`, niebo
  `--k0…--k5`, przycisk główny `--cta`, szkło `--veil*`, `--lum` (1 w ciemnym, 0 w jasnym). Kolory szerokiej gamy (P3) z odpowiednikiem sRGB.
- **Reguły** — `src/ui/horyzont.css`, trzecia warstwa kaskady: `@layer legacy, instrument, horyzont`. Każda reguła wymaga `data-look`.
- **Niebo** — `src/ui/sky.js`: wysokość słońca z daty i godziny (sama geometria, bez sieci i bez lokalizacji), barwy od nocy przez zmierzch do dnia.
  Liczone przy przerysowaniu i razem z zegarem widoku (co 30 s); w obecnym wyglądzie nic nie liczy.
- **Krój** — `python3 tools/fonts.py`: Mona Sans 2.000 z pakietu npm o sprawdzonej sumie, 154 znaki, 75 KB w dwóch plikach. Licencja OFL zastrzega
  nazwę „Mona”, dlatego wersja zmieniona nosi własną nazwę (`public/fonts/OFL-MonaSans.txt`). Zero bez kreski. Przeglądarka pobiera krój dopiero po
  włączeniu stylu; do pamięci offline trafia razem z resztą aplikacji.

## 3. Poprawki w obecnym wyglądzie (znalezione przy okazji)

1. **Ustawienia na komputerze:** pola wyboru nachodziły na opis „Karty w „Dziś”” — opis ma teraz co najmniej 14 rem szerokości.
2. **Ikona w środku zdania** (np. „Akcent kolanowy”) łamała wiersz — zostaje w linii tekstu.
3. **Strażnik wizualny w CI nie działał od D-121:** otwierał trening z 16.11 (przed Dniem zero), kończył się wyjątkiem, a zadanie i tak było zielone.
   Teraz: dzień 12.01.2027, brak zrzutów = błąd zadania, losowe wartości w „Dane” zamaskowane.

## 4. Kontrole

- **Obecny wygląd bez zmian:** 120 zrzutów (30 widoków i stanów × 390 i 1280 px × 2 motywy) porównanych z wersją sprzed etapu — różnią się tylko
  Ustawienia (nowy wiersz i poprawka 1).
- **Kontrast na niebie liczony z pikseli** (axe nie ocenia tekstu na gradiencie): po ok. 12 tys. wierszy tekstu na każdą z czterech konfiguracji, w tym
  „Dziś” o dziewięciu porach dnia — 0 poniżej progu WCAG AA.
- **Teksty mieszczą się** tak samo jak w obecnym wyglądzie (375 px, wszystkie widoki).

| Zestaw | Wynik |
|---|---|
| Lint, typy, budowa; `npm test` | 339 / 340 (1 pominięty — wymaga plików użytkownika) |
| `npm run e2e` (obecny wygląd) | 1816 / 1816 |
| Te same testy z włączonym „Horyzontem” | różnice tylko zamierzone: barwa tła, etykieta modułu w odcieniu światła, brak wiersza „Akcent” |
| `npm run e2e:horyzont` / `… webkit` | 37 / 37 i 24 / 24 |
| `npm run a11y` (oba wyglądy × 390 i 1280 px × 2 motywy) | 0 naruszeń |
| `npm run e2e:webkit` / `e2e:trening` / `cfa_smoke` / `plan_check` / `day_check` | 249 / 249 / 0 błędów |
| `npm run e2e:sync` / `e2e:cloud` / `budget` / `pdf:smoke` | 23 / 23 / 100 / 100 / 9 / 9 / poprawny |

Budżety podniesione świadomie na czas dwóch wyglądów obok siebie: arkusz 230 → 270 KB, wersja jednoplikowa 1900 → 2060 KB. Po wyborze jednego stylu wracają.

## 5. Ograniczenia

- To fundament: **układ ekranów jest jeszcze stary**. Nowe „Dziś”, dolny pasek i przyrządy treści z prototypu to etapy 2–4.
- Niesprawdzone na prawdziwym iPhonie — tylko w silniku Safari na komputerze.

## 6. Co dalej

Etap 2 — „Dziś” i dolny pasek (kapsuła „Dziś” oraz Dieta, Trening, Nauka, Więcej), tylko w stylu „Horyzont”. Od 20.02 do 20.03.2027 bez zmian układu.
