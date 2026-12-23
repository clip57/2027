# Raport D-129: „Horyzont”, etap 3 — Trening, Zapasy, tryby skupienia, oraz grupa Dieta z etapu 5 (23.12.2026)

Polecenie użytkownika: „Kontynuuj następne etapy. Zrób już wszystko jednocześnie”. Układ zmienia się tylko w stylu „Horyzont”. Dane, zdarzenia, synchronizacja, dawki,
gramatury, godziny i teksty źródłowe bez zmian. Wyniki testów całego przebiegu D-129–D-131: `RAPORT_D131.md` §4.

## 1. Co się zmieniło

| Ekran | Opis |
|---|---|
| Trening, sesja | nagłówek z tygodniem jako wieżami z serii, następna seria największym pismem, karta ćwiczenia z polami kg, powtórzenia i RIR w jednym wierszu, serie na tle ostatniej sesji, RIR, przerwa i zakres ruchu jako przyrządy, technika pod rozwinięciem, dziennik sesji, protokoły kolana i sauny |
| Trening, statystyki i historia | tonaż, serie i rekordy z prawdziwych zapisów, wykresy z suwakiem, historia tygodniami |
| Skupienie treningu | jedna seria na ekranie, przerwa odliczana na horyzoncie, ta sama kolejność serii co w sesji |
| Zapasy | ile kupić, wykres „na ile wystarczy” z zaznaczonymi zakupami, filtry w adresie, pozycja z paskiem dni, wykresem stanu i korektami; rzadsze działania pod „Więcej działań” |
| Lista zakupów | pełny ekran, koszyk, zmiana ilości, „Kupione” jako jedna operacja z „Cofnij” |
| Meal prep | wieże kart i kroków, ostrzeżenie „Brak na jutro”, następny krok największym pismem |
| Tryb gotowania | krok po kroku z minutnikiem, przesunięcie palcem i przycisk robią to samo |
| Dieta | posiłki jako kolumny z makroskładnikami, bilans dnia, podgląd innej fazy i dnia |
| Suplementacja | dawki według pór, regularność z odhaczeń, „na ile wystarczy” |

W dolnym pasku cała grupa Dieta świeci jako „Dieta”.

## 2. Pliki

- Dane i zapisy wspólne dla obu stylów: `trening_data.js`, `trening_parts.js`, `zapasy_tools.js`, `mealprep_data.js`, `suplementy_data.js`.
- Widoki: `trening_hz*.js`, `trening_focus_hz.js`, `zapasy_hz*.js`, `mealprep_hz.js`, `dieta_hz*.js`, `suplementy_hz.js`; reguły: `src/ui/horyzont-trening.css`, `horyzont-dieta.css`.
- Testy: `horyzont_trening.py`, `horyzont_zapasy.py`, `horyzont_dieta.py` (działanie, zapisy porównane ze stylem „Poprzedni”), `horyzont_ekrany.py` (rozmiary, język, kontrast każdego ekranu), wspólne dane syntetyczne `hz_seed.py`.

## 3. Ograniczenia

Niesprawdzone na prawdziwym iPhonie i MacBooku.
