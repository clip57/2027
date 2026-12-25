#!/usr/bin/env python3
"""Pakiet prywatny (D-035) — dostosowanie do bieżącej wersji planu i danych aplikacji (D-091).

Używane przez build_private_pack.py (nowy pakiet ze źródeł) oraz samodzielnie — aktualizacja ISTNIEJĄCEGO pakietu bez plików
źródłowych:
    python3 tools/extract/private_pack_lib.py ~/iCloud/2027/2027-prywatne.json ~/iCloud/2027/2027-prywatne-2026-09-27.json
Wynik zawsze POZA repozytorium. Treść pozostaje tekstem (bez HTML); nic nie jest dopisywane poza zaakceptowanymi zmianami treści
planu (te same reguły co w części publicznej, rekomp_common.REPLACE) i metadanymi wersji planu.

Kontrole:
- znaczniki: fragmenty `rek-priv` i `mp-why` muszą pokrywać wszystkie znaczniki {private:N} z src/data/rekomp.json i mealprep.json
  (inaczej część treści w aplikacji zostałaby ukryta) — błąd;
- sekcje rek-s1 i rek-s21 muszą istnieć — błąd;
- zdania z datami lub tygodniami planu są wypisywane do ręcznego przejrzenia (bez automatycznej zmiany).
Bez zależności zewnętrznych (tylko biblioteka standardowa)."""
import ast, datetime, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))

DATA = lambda f: json.load(open(os.path.join(REPO, "src", "data", f), encoding="utf8"))
REQUIRED = ("rek-s1", "rek-s21", "mp-why", "rek-priv")

# Zmiany dat planu w tekstach wcześniej wygenerowanych pakietów (D-086 → D-087 → D-090): zawsze do stanu bieżącego
UPGRADE = [
    ("Faza 0 (25.09–11.10)", "Faza 0 (27.09–11.10)", "D-090"),
    ("Faza 0 (26.09–11.10)", "Faza 0 (27.09–11.10)", "D-090"),
    ("25.09–11.10", "27.09–11.10", "D-090"),
    ("26.09–11.10", "27.09–11.10", "D-090"),
    ("ostatni dzień 25.03.2027", "ostatni dzień 21.03.2027", "D-087"),
    # D-100/D-101: Faza 0 (16.10–22.10; kalendarz od 12.10, 12–15.10 bez treningu), Faza 1 od 23.10, Faza 2 od 23.11
    ("Faza 0 (27.09–11.10)", "Faza 0 (16.10–22.10)", "D-101"),
    ("27.09–11.10", "16.10–22.10", "D-101"),
    ("Faza 0 (10.10–18.10)", "Faza 0 (16.10–22.10)", "D-101"),   # pakiety już zaktualizowane wcześniejszymi wersjami D-100
    ("10.10–18.10", "16.10–22.10", "D-101"),
    ("Faza 0 (12.10–18.10)", "Faza 0 (16.10–22.10)", "D-101"),
    ("12.10–18.10", "16.10–22.10", "D-101"),
    ("Faza 1 (19.10–22.11)", "Faza 1 (23.10–22.11)", "D-101"),
    ("19.10–22.11", "23.10–22.11", "D-101"),
    ("Faza 1 od 19.10.2026", "Faza 1 od 23.10.2026", "D-101"),
    ("Faza 1 (12.10–15.11)", "Faza 1 (19.10–22.11)", "D-100"),
    ("12.10–15.11", "19.10–22.11", "D-100"),
    ("Faza 2 (od 16.11)", "Faza 2 (od 23.11)", "D-100"),
    ("od 16.11", "od 23.11", "D-100"),
    ("Faza 1 od 12.10.2026, Faza 2 od 16.11.2026", "Faza 1 od 19.10.2026, Faza 2 od 23.11.2026", "D-100"),
    # D-103: Faza 0 do 11.11 (treningi 17.10–02.11, 03–11.11 bez treningu), Faza 1 od 12.11 do 10.12, Faza 2 od 11.12
    ("Faza 0 (16.10–22.10)", "Faza 0 (17.10–02.11)", "D-103"),
    ("16.10–22.10", "17.10–02.11", "D-103"),
    ("Faza 1 (23.10–22.11)", "Faza 1 (12.11–10.12)", "D-103"),
    ("23.10–22.11", "12.11–10.12", "D-103"),
    ("Faza 1 od 23.10.2026", "Faza 1 od 12.11.2026", "D-103"),
    ("Faza 2 (od 23.11)", "Faza 2 (od 11.12)", "D-103"),
    ("od 23.11", "od 11.12", "D-103"),
    # D-103c: początek całego planu 18.10 (Faza 0 18.10–02.11)
    ("Faza 0 (17.10–02.11)", "Faza 0 (18.10–02.11)", "D-103c"),
    ("17.10–02.11", "18.10–02.11", "D-103c"),
    # D-121: nowy początek planu — Dzień zero 23.11.2026, Faza 0 24.11–06.12, Faza 1 07.12–10.01, Faza 2 od 11.01.2027
    ("Faza 1 od 12.11.2026, Faza 2 od 11.12.2026", "Faza 1 od 07.12.2026, Faza 2 od 11.01.2027", "D-121"),
    ("Faza 0 (18.10–02.11)", "Faza 0 (24.11–06.12)", "D-121"),
    ("18.10–02.11", "24.11–06.12", "D-121"),
    ("Faza 1 (12.11–10.12)", "Faza 1 (07.12–10.01)", "D-121"),
    ("12.11–10.12", "07.12–10.01", "D-121"),
    ("Faza 2 (od 11.12)", "Faza 2 (od 11.01)", "D-121"),
    ("od 11.12", "od 11.01", "D-121"),
    # D-104: skyr 75 g (śniadanie i lunch) — sumy dobowe i wyliczone pochodne (tabele składu w rekomp.json aktualizuje tools/extract/diet_skyr75.py)
    ("100 g skyru pakujesz osobno", "75 g skyru pakujesz osobno", "D-104"),
    ("Dodanie 100 g produktu chłodzonego", "Dodanie 75 g produktu chłodzonego", "D-104"),
    ("2629 kcal w dni treningowe i cardio, 2332 kcal w dzień nietreningowy, średnia 2587 kcal/tydz. To o 179 kcal mniej niż punkt wyjścia",
     "2595 kcal w dni treningowe i cardio, 2298 kcal w dzień nietreningowy, średnia 2553 kcal/tydz. To o 213 kcal mniej niż punkt wyjścia", "D-104"),
    ("średnia tygodniowa rośnie z 2587 kcal w Fazie 0 do 2742 kcal w Fazie 1 i 2923 kcal w Fazie 2", "średnia tygodniowa rośnie z 2553 kcal w Fazie 0 do 2708 kcal w Fazie 1 i 2889 kcal w Fazie 2", "D-104"),
    ("~6% (Faza 0) → ~7% (Faza 1) → ~6% (Faza 2)", "~7% (Faza 0) → ~8% (Faza 1) → ~7% (Faza 2)", "D-104"),
    ("Deficyt jest niewielki (~6% w Fazie 0)", "Deficyt jest niewielki (~7% w Fazie 0)", "D-104"),
    ("Czwartek to 2332 kcal", "Czwartek to 2298 kcal", "D-104"),
]
REVIEW = re.compile(r"\b\d{1,2}\.\d{2}(?:\.\d{4})?\b|tydzie|tygod|tydz\.", re.I)


def plan_meta():
    ph, cfa = DATA("phases.json"), DATA("cfa.json")["D"]["stat"]
    return {"start": ph["start"], "phases": ph["phases"], "cfa": {"bloki": cfa["bloki"], "start": cfa["start"], "end": cfa["end"]},
            "decision": "D-090"}


def app_markers():
    """Znaczniki {private:N} używane w danych aplikacji (Rekompozycja, Meal Prep)."""
    grab = lambda f: sorted({int(m) for m in re.findall(r"\{private:(\d+)\}", open(os.path.join(REPO, "src", "data", f), encoding="utf8").read())})
    return {"rek-priv": grab("rekomp.json"), "mp-why": grab("mealprep.json")}


def private_rules():
    """Zaakceptowane zmiany treści planu stosowane także w tekstach prywatnych. Bez reguły „Tygodnie” → „Okres”
    (dotyczy nagłówka jednej tabeli publicznej; w tekście prywatnym zmieniłaby sens zdań)."""
    # Stałe czytane bez importu modułu (rekomp_common importuje BeautifulSoup — tu bez zależności zewnętrznych)
    tree = ast.parse(open(os.path.join(HERE, "rekomp_common.py"), encoding="utf8").read())
    const = {t.id: ast.literal_eval(n.value) for n in tree.body if isinstance(n, ast.Assign) for t in n.targets
             if isinstance(t, ast.Name) and t.id in ("REPLACE", "REPLACE_PRIVATE")}
    rules = [(o, n, r) for o, n, r, _ in const["REPLACE"] if o != "Tygodnie"] + list(const["REPLACE_PRIVATE"]) + UPGRADE
    return rules


def _texts(block):
    if block.get("text"): yield ("text", None)
    for i, _ in enumerate(block.get("items") or []): yield ("items", i)
    for i, row in enumerate(block.get("rows") or []):
        for j, _ in enumerate(row): yield ("rows", (i, j))


def _get(b, k, idx):
    return b["text"] if k == "text" else b["items"][idx] if k == "items" else b["rows"][idx[0]][idx[1]]


def _set(b, k, idx, v):
    if k == "text": b["text"] = v
    elif k == "items": b["items"][idx] = v
    else: b["rows"][idx[0]][idx[1]] = v


def apply_rules(pack, rules):
    """Zamiana tekstów w miejscu; zwraca {id reguły: liczba zastosowań}."""
    used = {}
    for s in pack["sections"]:
        for b in s["blocks"]:
            for k, idx in list(_texts(b)):
                t = _get(b, k, idx)
                for old, new, rid in rules:
                    if old in t:
                        used[rid] = used.get(rid, 0) + t.count(old)
                        t = t.replace(old, new)
                _set(b, k, idx, t)
    return used


def check(pack, markers=None):
    """Błędy blokujące: brak sekcji albo znaczników wymaganych przez dane aplikacji."""
    markers = markers or app_markers()
    errs = []
    if pack.get("format") != "2027-private" or not isinstance(pack.get("sections"), list):
        return ["to nie jest pakiet prywatny 2027 (format ≠ 2027-private)"]
    by = {s.get("id"): s for s in pack["sections"]}
    for sid in REQUIRED:
        if sid not in by: errs.append(f"brak sekcji {sid}")
    for sid, want in markers.items():
        have = {b.get("marker") for b in by.get(sid, {}).get("blocks", [])}
        miss = [m for m in want if m not in have]
        if miss: errs.append(f"{sid}: brak fragmentów dla znaczników {miss} — pakiet nie pasuje do danych aplikacji (wygeneruj go ze źródeł)")
    return errs


def review(pack):
    """Zdania z datami lub tygodniami — do ręcznego przejrzenia po zmianie planu (nie są zmieniane automatycznie)."""
    out = []
    for s in pack["sections"]:
        for b in s["blocks"]:
            for k, idx in _texts(b):
                t = _get(b, k, idx)
                if REVIEW.search(t): out.append((s["id"], t))
    return out


def finalize(pack, today=None):
    pack["created"] = today or datetime.date.today().isoformat()
    pack["plan"] = plan_meta()
    pack["schema"] = 1
    return pack


def upgrade(pack, today=None):
    """Istniejący pakiet → wersja zgodna z bieżącym planem. Zwraca (pakiet, użyte reguły, błędy, do przejrzenia)."""
    used = apply_rules(pack, private_rules())
    return finalize(pack, today), used, check(pack), review(pack)


def supplement(pack, sup):
    """D-135: dołożenie fragmentów z pliku uzupełnienia (jak mergeSupplement w src/core/private.js)."""
    if sup.get("format") != "2027-private-supplement": sys.exit("BŁĄD: to nie jest uzupełnienie pakietu (2027-private-supplement)")
    by = {s["id"]: s for s in pack["sections"]}
    for s in sup["sections"]:
        if s["id"] not in by: sys.exit(f"BŁĄD: brak sekcji {s['id']} w pakiecie")
        own = {b["marker"] for b in s["blocks"]}
        by[s["id"]]["blocks"] = sorted([b for b in by[s["id"]]["blocks"] if b.get("marker") not in own] + s["blocks"], key=lambda b: b.get("marker", 0))
    return pack


def refuse_repo(path):
    out = os.path.abspath(path)
    if out == REPO or out.startswith(REPO + os.sep): sys.exit("Odmowa: pakiet prywatny nie może być zapisany w repozytorium (D-035)")
    return out


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4): sys.exit("Użycie: python3 tools/extract/private_pack_lib.py <pakiet.json> <nowy-pakiet.json> [uzupełnienie.json]  (wszystkie poza repozytorium)")
    src, out = os.path.abspath(sys.argv[1]), refuse_repo(sys.argv[2])
    if src == out: sys.exit("Podaj inną ścieżkę wyjściową — oryginał zostaje bez zmian (kopia bezpieczeństwa)")
    base = json.load(open(src, encoding="utf8"))
    if len(sys.argv) == 4: supplement(base, json.load(open(sys.argv[3], encoding="utf8")))
    pack, used, errs, rev = upgrade(base)
    print("Zastosowane zmiany treści:", ", ".join(f"{k} ×{v}" for k, v in sorted(used.items())) or "brak")
    if rev:
        print(f"Do przejrzenia ({len(rev)} — daty lub tygodnie; bez automatycznej zmiany):")
        for sid, t in rev: print(f"  [{sid}] {t[:160]}")
    if errs: sys.exit("BŁĄD: " + "; ".join(errs))
    json.dump(pack, open(out, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print(f"Zapisano {out} — plan od {pack['plan']['start']} ({pack['plan']['decision']}). Zaimportuj go w module Dane.")
