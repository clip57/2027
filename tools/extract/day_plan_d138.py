"""D-138 (decyzja użytkownika 27.12.2026, wariant „1B”): godziny pielęgnacji w planie dnia od 28.12.2026.

1. Rano: gotowanie 07:15–07:52 (było do 08:00) i nowy slot 07:52–08:00 „Poranna pielęgnacja, część 2”.
2. Wieczór: mycie od 20:25; z blokiem nauki o 21:00 do 20:40 (kolacja przygotowywana 20:40–20:50), w pozostałe dni do 20:45.
3. Soboty z wieczorem przesuniętym przez symulację (06.03, 13.03): mycie 20:40–20:55 (było 5 min).
Dni wcześniejsze bez zmian. Reguły stosuje `careHours` w `src/core/resolver.js`. Skrypt jest idempotentny.
"""
import json
import pathlib

P = pathlib.Path(__file__).resolve().parents[2] / "src/data/day_template.json"

CARE = {
    "decision": "D-138", "from": "2026-12-28", "prepTo": "07:52",
    "wash": {"from": "20:25", "to": "20:45", "to21": "20:40"},
    "late": {"slot": "slot.2040.v120", "to": "20:55"},
    "morning": {"id": "slot.0752", "from": "07:52", "to": "08:00", "domain": "regen", "title_src": "Poranna pielęgnacja, część 2",
                "badges_src": ["Pielęgnacja"], "desc_src": "", "role": "static", "key": None, "items": [], "decision": "D-138"},
}

if __name__ == "__main__":
    t = json.loads(P.read_text(encoding="utf-8"))
    t["careHours"] = CARE
    P.write_text(json.dumps(t, ensure_ascii=False, indent=1), encoding="utf-8")
    print("day_template.json zaktualizowany (D-138)")
