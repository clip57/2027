# Raport D-135: ochrona danych i start aplikacji (25.12.2026)

Polecenie użytkownika po audycie bezpieczeństwa: „Wprowadź poprawki”.

## Zmiany
- **Pakiet prywatny:** 49 fragmentów Rekompozycji (zdania o zdrowiu i wartości zależne od masy ciała) przeniesionych z danych publicznych do pakietu prywatnego. Znaczniki 31–79, numery 1–30 bez zmian. Skrypt `tools/extract/private_d135.py` zna tylko miejsca w pliku, nie treść.
- **Uzupełnienie pakietu:** plik `2027-prywatne-uzupelnienie.json` (format `2027-private-supplement`), importowany w „Dane”. Aplikacja dokłada fragmenty do zaimportowanego pakietu i zapisuje całość istniejącym zdarzeniem `private.pack`. Osobny format, żeby wcześniejsza wersja aplikacji nie zastąpiła nim całego pakietu. To samo na pliku: `private_pack_lib.py <pakiet> <nowy> <uzupełnienie>`.
- **Ostrzeżenie w „Dane”:** wymienia też pomiary z Poranka i dawki prywatne w nieszyfrowanym pliku synchronizacji.
- **Linia dnia:** najpierw wszystkie pomiary podpisów, potem usuwanie niemieszczących się (jedno przeliczenie układu zamiast wielu). Wygląd bez zmian.
- **GitHub Actions:** akcje przypięte do pełnych identyfikatorów commitów. **`cross-spawn`** zaktualizowany (tylko narzędzia deweloperskie).
- **Narzędzia:** masa ciała w skrypcie D-104 i daty w generatorze PDF usunięte z kodu.

## Pominięte
Wczytywanie tylko wybranego stylu: „Horyzont” leży na warstwach `legacy` i `instrument`, więc i tak potrzebuje wszystkich arkuszy.

## Kontrola
`tests/unit/private-public.test.mjs`: skróty przeniesionych zdań i ogólne wzorce w `src/data/*.json`, import uzupełnienia, odmowa bez pakietu, ponowny import.

## Ograniczenia
- Treść pozostaje w historii git; usunięcie wymaga przepisania historii i osobnej decyzji.
- Kalorie, makroskładniki i zakresy docelowe są nadal publiczne, więc masę ciała można oszacować.
- Bez uzupełnienia Rekompozycja pokazuje w tych miejscach kłódkę, a Diagnostyka ostrzeżenie.
