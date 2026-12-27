# Raport D-137: przypomnienie o kroku pielęgnacji (27.12.2026)

Polecenie użytkownika: krok pielęgnacji o stałej godzinie ma mieć przypomnienie. Na gałęzi roboczej, nieopublikowane.

## 1. Zmiana
- **Krok pielęgnacji ma opcjonalną godzinę przypomnienia** (pole `remind`, GG:MM): w pliku importu `2027-care` i w oknie edycji kroku („Przypomnienie w kalendarzu”).
- **Plik .ics („Dane” → „Przypomnienia w kalendarzu”)** ma nowy rodzaj „Pielęgnacja (kroki z przypomnieniem)”, domyślnie zaznaczony. Bez kroków z godziną nic nie dodaje.
- **Wydarzenie cykliczne** (RRULE) od dnia eksportu albo startu kroku do końca kroku lub planu, bez względu na wybrany okres. Obsługuje dni tygodnia i cykle.

## 2. Prywatność
Kalendarz jest poza aplikacją i jej szyfrowaniem. Wydarzenie nazywa się zawsze „Pielęgnacja” i nie zawiera treści kroku ani produktu. Identyfikator kroku jest zamieniany na skrót, bo id kroku dodanego w aplikacji zawiera początek jego nazwy.

## 3. Dane
`remind` to nowe pole w treści `care.def`, nieobowiązkowe. Typy zdarzeń, `reduce()`, baza i format synchronizacji bez zmian; starsza wersja aplikacji pole pomija.

## 4. Kod i testy
`careEvents` w `src/core/ics.js`, pole w `src/modules/pielegnacja_edit.js`. Testy: `tests/unit/ics.test.mjs`, scenariusz Pielęgnacji w `tests/e2e/e2e.py` (tylko dane syntetyczne).

## 5. Ograniczenia
- Aplikacja nie wysyła powiadomień sama. Po zmianie godziny plik trzeba pobrać ponownie.
- Po usunięciu kroku wydarzenie trzeba usunąć z kalendarza ręcznie.
- Import planu nie kończy kroków, których nie ma w nowym pliku (do decyzji użytkownika).
