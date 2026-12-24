"""D-132 (decyzja użytkownika 24.12.2026) — nowe plany CFA i MPW 2027, wersja 5, z plików użytkownika; uruchamiać PO plan_d123.py (ostatni).

Pliki źródłowe użytkownika (poza repozytorium): SOURCES_DIR/MASTER_SCHEDULE_MPW_2027_OPTYMALNY_v5.csv i …_CFA_2027_OPTYMALNY_v5.csv
(ścieżki można podać też argumentami: plan_d132.py <mpw.csv> <cfa.csv>).

1. Plan CFA Level I 2027: 374 bloki, 25.12.2026–12.05.2027 (egzamin 13.05.2027). Zastępuje plan D-123 w całości; `CFA_PLAN_VERSION` 18 w kodzie
   (dawne odhaczenia zostają w dzienniku, ale się nie liczą). Trzy mocki: 18.04 (bezpłatny), 01.05 i 08.05 (oficjalne LES) — nazwy w `mockName`.
2. Plan MPW 2027: 393 bloki, 24.12.2026–19.03.2027, egzamin 20.03.2027 o 11:00. Zastępuje plan D-123; `MPW_PLAN_VERSION` 3 w kodzie.
   Symulacje w tych samych dniach co w D-123; 06.03 i 13.03 zaczynają się o 11:20 (wcześniej 13:30).
3. Plan dnia (`week.json`): zmieniają się tylko notatki świąt (godziny bloków) i symulacji 06.03, 13.03 (godziny arkusza). Praca dyplomowa, studia, praca, wyjątki i warianty dnia bez zmian —
   skrypt przerywa działanie, gdy blok nauki wchodzi na pisanie, studia, egzamin albo godziny pracy.
4. Zapis pól — treść bez zmian: odsyłacze „etykieta: adres” → „etykieta → adres” (jak w D-123, plan-split.js); puste `zrodlo` (książki papierowe,
   regulaminy ze strony GPW) → nazwa z pola `material`; z nazw plików usunięty dopisek strony pobrania.
Skrypt jest idempotentny.
"""
import os
import pathlib
import re
import sys
from collections import Counter, OrderedDict

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import plan_d123 as p  # noqa: E402 — wspólne funkcje (rows, blocks, stat, stages, knf_areas, load, dump, span)

SRC_DIR = pathlib.Path(os.environ.get("SOURCES_DIR", "."))
MPW_CSV = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else SRC_DIR / "MASTER_SCHEDULE_MPW_2027_OPTYMALNY_v5.csv"
CFA_CSV = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else SRC_DIR / "MASTER_SCHEDULE_CFA_2027_OPTYMALNY_v5.csv"
DEC = p.DEC = "D-132"
SITE = re.compile(r"(?: - |%20-%20)libgen\.li(?: \(1\)|%20%281%29)")


def norm(bl):
    for b in bl:
        for k, v in b.items():
            if isinstance(v, str) and "libgen" in v:
                b[k] = SITE.sub("", v)
                assert "libgen" not in b[k], f"{b['id']}: {k}"
        if "zrodlo" not in b:
            b["zrodlo"] = b["material"].split(": ")[0]
            b.move_to_end("zrodlo")
        links = b.get("odsylacze_do_materialow")
        if links:
            out = []
            for x in links.split(" | "):
                m = re.fullmatch(r"(.+?): ((?:\./|https://)\S+)", x)
                if not m:
                    raise SystemExit(f"{b['id']}: odsyłacz w nieznanym formacie: {x}")
                out.append(f"{m[1]} → {m[2]}")
            b["odsylacze_do_materialow"] = " | ".join(out)
    return bl


def source(path, plan, bl, st):
    return f"{path.name.split('-', 1)[-1] if re.match(r'[0-9a-f]{8}-', path.name) else path.name} (plan {plan}, {len(bl)} bloków, {st['start']}–{st['end']}) — {DEC}"


def cfa():
    bl = norm(p.blocks(p.rows(CFA_CSV)))
    first, last, pages, weight = {}, {}, Counter(), {}
    for b in bl:
        t = b.get("dzial_cfa")
        if t in p.TOPICS and b.get("waga_na_egzaminie"):
            assert weight.setdefault(t, b["waga_na_egzaminie"]) == b["waga_na_egzaminie"], f"{t}: różne wagi"
        if b["tryb"] == "LEKTURA":
            assert t in p.TOPICS, f"{b['id']}: lektura bez działu"
            b["topic"] = t
            first.setdefault(t, b["data"]); last[t] = b["data"]; pages[t] += int(b.get("liczba_stron") or 0)
    if set(p.TOPICS) - set(first):
        raise SystemExit("CFA: działy bez lektury")
    topics = [{"kod": k, "tytul": p.TOPICS[k], "waga": weight.get(k, ""), "strony": pages[k], "start": first[k], "koniecd": last[k]}
              for k in sorted(first, key=lambda x: first[x])]
    name = {}
    for b in bl:
        if b["tryb"] == "ARKUSZ":
            assert name.setdefault(b["data"], b["temat"].split(":")[0]) == b["temat"].split(":")[0], b["id"]
    D = OrderedDict(version=f"CFA_L1_2027_{len(bl)}_{bl[0]['data'].replace('-', '')}", previousVersion=None, bloki=bl, cfa=topics,
                    mockCFA=sorted(name), mockName=name, mockSessions=False, nightRecall=[], etapy=p.stages(bl), stat=p.stat(bl))
    D["stat"].update(cfa=len(bl), mpw=0, recall=0, recallEvening=0, recallFinal=0)
    exam = p.load("cfa.json")["exam"]
    assert D["stat"]["end"] < exam, "CFA: bloki w dniu egzaminu lub po nim"
    p.dump("cfa.json", {"schema": 1, "generated_from": source(CFA_CSV, "CFA Level I 2027", bl, D["stat"]), "exam": exam, "D": D})
    print(f"cfa.json: {D['version']}, {D['stat']['dni']} dni, mocki {name}")
    return bl


def mpw():
    bl = norm(p.blocks(p.rows(MPW_CSV)))
    test = {}
    for b in bl:
        if b["tryb"] == "ARKUSZ":
            d = re.search(r"\d{2}\.\d{2}\.\d{4}", b["do_przeczytania"])[0]
            assert test.setdefault(b["data"], d) == d, b["id"]
    D = OrderedDict(version=f"MPW_2027_{len(bl)}_{bl[0]['data'].replace('-', '')}", bloki=bl, stat=p.stat(bl), mockCFA=sorted(test), simTest=test,
                    fpEnd=[b for b in bl if b["tryb"] == "LEKTURA"][-1]["data"], etapy=p.stages(bl), cfa=p.knf_areas(bl))
    assert D["stat"]["end"] < p.MPW_EXAM, "MPW: bloki w dniu egzaminu lub po nim"
    p.dump("mpw.json", {"schema": 1, "generated_from": source(MPW_CSV, "MPW 2027", bl, D["stat"]), "exam": p.MPW_EXAM, "examTime": p.MPW_EXAM_TIME, "D": D})
    print(f"mpw.json: {D['version']}, {D['stat']['dni']} dni, symulacje {test}, koniec lektury {D['fpEnd']}")
    return bl


def week(cfa_bl, mpw_bl):
    import datetime as dt
    w = p.load("week.json")
    wb, work, ex, slots = w["blocks"], w["work"], w["exceptions"], set()
    for b in cfa_bl + mpw_bl:
        d, (f, t) = b["data"], b["godz"].split("–")
        assert (d, f) not in slots, f"{b['id']}: dwa bloki o {f} {d}"
        slots.add((d, f))
        x = wb.get(d)
        if x and x["kind"] != "wolne":
            assert not (f < x.get("until", "15:23") and t > x.get("from", "08:00")), f"{b['id']}: {d} {f} w godzinach „{x['short']}”"
        assert d not in w["thesis"]["days"], f"{b['id']}: {d} — dzień pracy dyplomowej"
        if not x and d >= work["from"] and dt.date.fromisoformat(d).isoweekday() <= 5 and d not in work["holidays"] + work["leave"]:
            assert f >= work["slotTo"], f"{b['id']}: {d} {f} w godzinach pracy"
    note = lambda d: p.note_blocks(cfa_bl, mpw_bl, d)
    ex["2026-12-24"]["note"] = f"Wigilia: bez treningu i sauny (D-121), dieta NT; {note('2026-12-24')}"
    for d in ("2026-12-25", "2026-12-26", "2026-12-27"):
        ex[d]["note"] = f"Boże Narodzenie: bez treningu i zakupów (dieta NT); {note(d)}"
    ex["2027-01-01"]["note"] = f"Nowy Rok: bez treningu (D-109), dieta NT; {note('2027-01-01')}"
    for d in ("2027-03-06", "2027-03-13"):   # w v5 arkusz zaczyna się o 11:20 (E, G, K: 53 + 53 + 60 min); omówienie 14:30 i 15:30
        sim = [b["godz"].split("–") for b in mpw_bl if b["data"] == d and b["tryb"] == "ARKUSZ"]
        assert (sim[0][0], sim[-1][1]) == ("11:20", "14:30"), f"{d}: arkusz {sim}"
        ex[d]["note"] = f"Symulacja MPW {sim[0][0]}–{sim[-1][1]}; trening 18:30–19:50"
    p.dump("week.json", w)
    print("week.json: notatki 24–27.12, 01.01, 06.03 i 13.03; bez kolizji z pisaniem, studiami i pracą")


if __name__ == "__main__":
    c, m = cfa(), mpw()
    week(c, m)
