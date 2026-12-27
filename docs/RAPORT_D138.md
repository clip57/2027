# Raport D-138: godziny pielęgnacji w planie dnia (27.12.2026)

Decyzja użytkownika: wariant „1B”. Na gałęzi roboczej, nieopublikowane.

## 1. Plan dnia od 28.12.2026
- **Rano:** gotowanie 07:15–07:52 (było do 08:00), nowy punkt 07:52–08:00 „Poranna pielęgnacja, część 2”.
- **Wieczór:** mycie od 20:25. Z nauką o 21:00 do 20:40, kolację przygotowuje się 20:40–20:50; w pozostałe dni do 20:45. Powrót do domu, a w czwartki zakupy, kończą się o 20:25.
- **06.03 i 13.03 (symulacje):** mycie 20:40–20:55, przygotowanie kolacji 20:55–21:00.
- **Niedziela z basenem, 20.02 i 21.02:** bez zmian (prysznic całego ciała 30 min).
- Dni do 27.12.2026 bez zmian.

## 2. Poprawka „Horyzontu”
Wiersz bloku nauki w „Dziś” pomijał kroki pielęgnacji przypięte do godziny bloku. Teraz pokazuje ich liczbę, a po rozwinięciu listę.

## 3. Kod
Dane: `careHours` w `day_template.json` (skrypt `tools/extract/day_plan_d138.py`). Reguła: `careHours` w `resolver.js`, ostatnia w `templateFor`. Sloty zastępcze dostają identyfikatory szablonu, żeby kroki trafiały wprost. Model danych bez zmian.

## 4. Testy
`day_check`: 0 błędów (ciągłość doby, bloki, kolacja, dawki). Zmienione oczekiwane godziny w testach jednostkowych, nowa część `pielegnacja` w `horyzont_dzis.py` (dane syntetyczne).
