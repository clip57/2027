# Raport D-131: „Horyzont”, etap 5 — pozostałe ekrany (23.12.2026)

Po tej części **każdy ekran ma układ „Horyzontu”**. Styl „Poprzedni” zostaje do wyboru w Ustawieniach. Dane, zdarzenia, synchronizacja i teksty źródłowe bez zmian.

## 1. Co się zmieniło

| Ekran | Opis |
|---|---|
| Kalendarz | siatka miesiąca z wieżami bloków nauki, legenda działa jak filtr, podgląd wybranego dnia |
| Pielęgnacja | pory dnia, tydzień, produkty, plan i tryb rutyny z odliczaniem „odczekaj”; okna edycji i eksport wspólne dla obu stylów |
| Więcej | pole na każdy moduł spoza dolnego paska: bieżąca wartość i mały rysunek z tych samych danych co w module; także praca dyplomowa i widok na stojak |
| Ustawienia | trzy podglądy motywu z sylwetką dzisiejszego dnia, przełącznik ruchu, trzy miejsca dolnego paska; klucze i wartości bez zmian |
| Bezpieczeństwo żywności | termometr z granicami temperatur, limity na wspólnej skali czasu, pełna tabela, poradnik ze spisem |
| Plan rekompozycji | bieżąca faza z kaloriami dzień po dniu, spis sekcji z trafieniami szukania, artykuł z tabelami; pakiet prywatny jak dotąd |
| Dane i synchronizacja | liczba zdarzeń, zapisy z 60 dni, dziennik według rodzaju, te same sekcje i przyciski w dwóch kolumnach |

## 2. Poprawki przy okazji

- Plakietka w pasku górnym nie pokazuje „Za chwilę synchronizacja”, gdy chmura nie jest skonfigurowana (oba style).
- Daty w diagnostyce i w podglądzie importu w polskim zapisie zamiast rrrr-mm-dd (oba style).
- Pole „Powtórz hasło szyfrowania” na drugim urządzeniu pozostaje ukryte (błąd nowego arkusza znaleziony w teście chmury, przed publikacją).
- „Czas treningu” bez tła termometru: dwa ekrany miały tę samą nazwę klasy. Nowy test wykrywa takie kolizje na wszystkich ekranach.
- „Więcej działań” w Zapasach nie zamyka się po zapisie stanu.
- Plakietka synchronizacji po zmianie ekranu od razu pokazuje ostatni stan, bez chwili pustego pola (oba style).

## 3. Pliki

`kalendarz_data.js`, `kalendarz_hz.js`, `pielegnacja_data.js`, `pielegnacja_edit.js`, `pielegnacja_hz.js`, `pielegnacja_focus_hz.js`, `wiecej_hz.js`, `src/ui/settings_hz.js`, `bezpieczenstwo_hz.js`,
`rekompozycja_hz.js`, `wiedza_hz.js`, `wiedza_tab_hz.js`, `dane_hz.js`; reguły: `horyzont-system.css`, `horyzont-wiedza.css`, `horyzont-dane.css`. Testy: `horyzont_system.py`, `horyzont_ekrany.py`.

## 4. Kontrole (D-129–D-131 razem)

@@WYNIKI@@

## 5. Budżet wydajności

@@BUDZET@@

## 6. Ograniczenia

- Niesprawdzone na prawdziwym iPhonie i MacBooku.
- Dwa style obok siebie podwajają kod widoków. Decyzja, czy „Poprzedni” może zniknąć, należy do użytkownika (`HORYZONT.md` §14).
- Przy szerokości 320 px podpisy w dolnym pasku są skracane.
