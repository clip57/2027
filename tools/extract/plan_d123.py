"""D-123 (decyzje użytkownika 19.12.2026) — nowe plany CFA i MPW 2027 z plików użytkownika; uruchamiać PO pozostałych skryptach planu (ostatni).

Pliki źródłowe użytkownika (poza repozytorium): SOURCES_DIR/MASTER_SCHEDULE_MPW_2027_FINAL.csv i SOURCES_DIR/MASTER_SCHEDULE_CFA_2027_FINAL.csv
(ścieżki można podać też argumentami: plan_d123.py <mpw.csv> <cfa.csv>).

1. Plan CFA Level I 2027: 396 bloków, 19.12.2026–12.05.2027 (egzamin 13.05.2027). Zastępuje plan D-116 (451 bloków) w całości — bloki
   23.11–18.12 starego planu usunięte z danych; `CFA_PLAN_VERSION` 17 w kodzie (dawne odhaczenia się nie liczą). Próby: arkusze LES 01.05 i 08.05.
2. Plan MPW 2027: 394 bloki, 20.12.2026–19.03.2027 (19.03 — dzień przed egzaminem), egzamin 20.03.2027 o 11:00 (dawniej 21.03).
   Zastępuje plan v8 (D-096/D-116) w całości; `MPW_PLAN_VERSION` 2 w kodzie (odhaczenia `mpw.done` z polem `plan`, dawne się nie liczą).
   Symulacje: arkusze MPW 1–5 (21.02, 27.02, 06.03, 13.03, 17.03), omówienie 18.03.
3. Godziny bloków wprost z plików (także czwartki 16:00 / 17:00 / 18:00) — bez `week.studyMoves` (D-120, D-121) i bez `week.mpwShift` (D-097).
4. Plan dnia (`week.json`):
   • praca: styczeń 2027 bez pracy (`work.from` = 01.02.2027); wolne od pracy 19.03 i 10–12.05.2027 (`work.leave`);
   • praca dyplomowa usunięta w dni kolizji z blokami 08:00–11:03 (19.12.2026, 02–03.01, 16–17.01, 23–24.01, 30–31.01.2027);
   • egzamin MPW 20.03.2027 11:00 (blok weekendu przeniesiony z 21.03); 20.03 — zwykła sobota (wyjątek D-120 „dzień przed egzaminem” usunięty);
   • 19.03 — dzień przed egzaminem: bez treningu, dieta NT, wariant `d123_1903` (blok U 17:40–18:40);
   • 20.02 (zjazd V, etyka CFA 16:40–19:40): bez treningu, dieta NT, wariant `d120_2102` (jak 21.02);
   • notatki świąt z godzinami bloków z nowych planów (24–27.12, 01.01);
   • nowe terminy pracy dyplomowej (decyzja użytkownika 19.12.2026): przed egzaminem CFA 10.04, 11.04, 17.04, 18.04.2027 08:00–11:03
     (bez 02.05); po egzaminie — każdy weekend bez studiów do końca czerwca 08:00–15:23 (jak zjazd): 15–16.05, 22–23.05, 12–13.06,
     19–20.06, 26–27.06, 03–04.07, 10–11.07.2027 (weekendy 29–30.05 i 05–06.06 — studia); poranek 20.12.2026 usunięty (decyzja 20.12.2026).
     20.03 (egzamin MPW) — trening bez zmian;
   • praca dyplomowa w dni robocze po egzaminie CFA (decyzja użytkownika 19.12.2026): 14.05–15.07.2027 (bez święta 27.05), 3 bloki dziennie
     w godzinach bloków nauki dni roboczych od 01.02 bez bloku o 22:00 — pn–śr i pt 15:30, 16:40, 21:00; czwartek 16:00, 17:00, 18:00
     (wariant `czwartek_st`, jak w czwartki z blokami MPW) — `week.thesis`;
   • decyzja 20.12.2026: poranek 21.03; 05.06 — poranek 08:00–11:03, egzamin końcowy studiów w planie od 11:20 (`from`, `thesis.dateTimes`);
     06.06 — cały dzień; 21.06 — obrona pracy dyplomowej (studia podyplomowe, blok `egzamin`), bez pisania; 22.06 — bez obron (zwykły dzień
     roboczy z pisaniem); okres 16.07–15.08.2027 — dni robocze po 3 bloki, weekendy 08:00–15:23.
Skrypt jest idempotentny.
"""
import csv
import datetime as dt
import json
import os
import pathlib
import re
import sys
from collections import Counter, OrderedDict

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "src/data"
SRC_DIR = pathlib.Path(os.environ.get("SOURCES_DIR", "."))
MPW_CSV = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else SRC_DIR / "MASTER_SCHEDULE_MPW_2027_FINAL.csv"
CFA_CSV = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else SRC_DIR / "MASTER_SCHEDULE_CFA_2027_FINAL.csv"
DEC = "D-123"
CFA_VERSION = "CFA_L1_2027_396_20261219"
MPW_VERSION = "MPW_2027_394_20261220"
MPW_EXAM, MPW_EXAM_TIME, OLD_EXAM = "2027-03-20", "11:00", "2027-03-21"
THESIS_MORNING = ["2027-03-21", "2027-04-10", "2027-04-11", "2027-04-17", "2027-04-18"]   # 08:00–11:03 (21.03 — dzień po egzaminie MPW, decyzja 20.12.2026)
THESIS_FULL = ["2027-05-15", "2027-05-16", "2027-05-22", "2027-05-23", "2027-06-12", "2027-06-13", "2027-06-19", "2027-06-20",
               "2027-06-26", "2027-06-27", "2027-07-03", "2027-07-04", "2027-07-10", "2027-07-11",
               "2027-06-06", "2027-07-17", "2027-07-18", "2027-07-24", "2027-07-25", "2027-07-31", "2027-08-01", "2027-08-07", "2027-08-08",
               "2027-08-14", "2027-08-15"]   # po egzaminie CFA: weekendy bez studiów do 15.08 — 08:00–15:23 (sloty A–G, jak zjazd); 06.06 i 16.07–15.08 — decyzja 20.12.2026
THESIS_GONE = ["2026-12-19", "2026-12-20", "2027-01-02", "2027-01-03", "2027-01-16", "2027-01-17", "2027-01-23", "2027-01-24", "2027-01-30", "2027-01-31"]
# Dni robocze po egzaminie CFA (13.05.2027) do 15.08.2027 — 3 bloki dziennie jak dni robocze od 01.02 (bez bloku wieczornego 22:00);
# bez 21.06 (obrona pracy dyplomowej ze studiów podyplomowych — decyzja 20.12.2026)
THESIS_WD_FROM, THESIS_WD_TO = "2027-05-14", "2027-08-15"
THESIS_WD_SKIP = ["2027-06-21"]
# Poranek pracy dyplomowej w dzień z egzaminem końcowym studiów (05.06): bloki 08:00–11:03, egzamin w planie od 11:20 (`from` bloku weekendu)
THESIS_DATE_TIMES = {"2027-06-05": ["08:00–08:53", "09:10–10:03", "10:10–11:03"]}
FINAL_EXAM, FINAL_EXAM_FROM = "2027-06-05", "11:20"
DEFENSE, DEFENSE_ALT = "2027-06-21", "2027-06-22"   # obrona 21.06; 22.06 — bez obron (zwykły dzień roboczy)
THESIS_TIMES = {"1": ["15:30–16:23", "16:40–17:33", "21:00–21:53"], "2": ["15:30–16:23", "16:40–17:33", "21:00–21:53"],
                "3": ["15:30–16:23", "16:40–17:33", "21:00–21:53"], "4": ["16:00–16:53", "17:00–17:53", "18:00–18:53"],
                "5": ["15:30–16:23", "16:40–17:33", "21:00–21:53"]}
WORK_FROM = "2027-02-01"
LEAVE = ["2027-03-19", "2027-05-10", "2027-05-11", "2027-05-12"]
FREE = {"dayType": "free", "session": None, "sessionName": "Bez treningu", "sauna": 0, "diet": "NT"}
# Działy CFA (kody z planu — `dzial_cfa` bloków lektury) — nazwy tomów Curriculum 2027
TOPICS = {"QM": "Quantitative Methods", "ECO": "Economics", "CF": "Corporate Finance", "FSA": "Financial Statement Analysis",
          "EQ": "Equity Investments", "FI": "Fixed Income", "DER": "Derivatives", "AI": "Alternative Investments",
          "PC": "Portfolio Management", "ETH": "Ethical and Professional Standards"}
# Obszary zakresu KNF (pierwszy poziom; prawo — drugi poziom) — nazwy z dotychczasowego planu MPW (D-095), kod zawsze widoczny
KNF = {"1.1": "Prawo cywilne", "1.2": "Spółki handlowe (KSH)", "1.4": "Papiery wartościowe", "1.5": "Oferta publiczna i spółki publiczne",
       "1.6": "Obrót instrumentami finansowymi, firmy inwestycyjne", "1.7": "Nadzór KNF", "1.8": "Fundusze inwestycyjne",
       "1.10": "KDPW, KDPW_CCP, ASO, BondSpot", "2": "Sprawozdawczość finansowa i rachunkowość", "3": "Rynki i instrumenty finansowe",
       "4": "Matematyka finansowa", "5": "Instrumenty dłużne", "6": "Analiza i wycena", "7": "Instrumenty pochodne", "8": "Zarządzanie portfelem",
       "9": "Obrót giełdowy", "10": "Etyka"}


def load(p):
    return json.loads((DATA / p).read_text(encoding="utf-8"))


def dump(p, o, indent=1):
    (DATA / p).write_text(json.dumps(o, ensure_ascii=False, indent=indent), encoding="utf-8")


def rows(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        out = list(csv.DictReader(f))
    if [int(r["nr"]) for r in out] != list(range(1, len(out) + 1)):
        raise SystemExit(f"{path.name}: numeracja bloków nieciągła")
    for r in out:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", r["data"]) or not re.fullmatch(r"\d{2}:\d{2}–\d{2}:\d{2}", r["godz"]):
            raise SystemExit(f"{path.name} nr {r['nr']}: data lub godzina w złym formacie")
    return out


def blocks(src):
    out = []
    for r in src:
        b = OrderedDict((k, v) for k, v in r.items() if v != "")
        b["nr"] = int(r["nr"])
        b.setdefault("zakres", r["do_przeczytania"])   # wyszukiwanie w harmonogramie i palecie ⌘K
        out.append(b)
    return out


def minutes(b):
    f, t = b["godz"].split("–")
    return int(t[:2]) * 60 + int(t[3:]) - int(f[:2]) * 60 - int(f[3:])


def stat(bl):
    days = sorted({b["data"] for b in bl})
    per = Counter(b["data"] for b in bl)
    return OrderedDict(bloki=len(bl), dni=len(days), godziny=round(sum(minutes(b) for b in bl) / 60, 2),
                       kat=dict(Counter(b["kategoria"] for b in bl)), tryb=dict(Counter(b["tryb"] for b in bl)),
                       start=days[0], end=days[-1], uklad=f"{min(per.values())}–{max(per.values())} bloków dziennie")


def stages(bl):
    """Etapy planu (kolumna `etap`) w kolejności pierwszego bloku: zakres dat i liczba bloków."""
    m = OrderedDict()
    for b in bl:
        s = m.setdefault(b["etap"], {"nazwa": b["etap"], "od": b["data"], "do": b["data"], "bl": 0})
        s["do"], s["bl"] = b["data"], s["bl"] + 1
    return list(m.values())


# ---------- 1. CFA
def cfa():
    bl = blocks(rows(CFA_CSV))
    for b in bl:
        if b["tryb"] == "LEKTURA" and b.get("dzial_cfa") in TOPICS:
            b["topic"] = b["dzial_cfa"]   # pierwsze przejście działu (widok „Plan” — postęp działów)
    first, last, pages = {}, {}, Counter()
    for b in bl:
        if b.get("topic"):
            first.setdefault(b["topic"], b["data"]); last[b["topic"]] = b["data"]; pages[b["topic"]] += int(b.get("liczba_stron") or 0)
    missing = set(TOPICS) - set(first)
    if missing:
        raise SystemExit(f"CFA: działy bez lektury {missing}")
    topics = [{"kod": k, "tytul": TOPICS[k], "waga": "", "strony": pages[k], "start": first[k], "koniecd": last[k]} for k in sorted(first, key=lambda x: first[x])]
    mocks = sorted({b["data"] for b in bl if b["tryb"] == "ARKUSZ"})
    old = load("cfa.json")
    D = OrderedDict(version=CFA_VERSION, previousVersion=None, bloki=bl, cfa=topics, mockCFA=mocks,
                    mockSessions=False,   # próby LES mają zwykłe litery slotów (bez szablonu dnia mocka S1/S2 — D-019)
                    nightRecall=[],       # bez sesji recall 22:00
                    etapy=stages(bl), stat=stat(bl))
    D["stat"].update(cfa=len(bl), mpw=0, recall=0, recallEvening=0, recallFinal=0)
    dump("cfa.json", {"schema": 1, "generated_from": f"MASTER_SCHEDULE_CFA_2027_FINAL.csv (plan CFA Level I 2027, {len(bl)} bloków, "
                      f"{D['stat']['start']}–{D['stat']['end']}) — {DEC}, egzamin 13.05.2027 — D-117", "exam": old["exam"], "D": D})
    print(f"cfa.json: {len(bl)} bloków, {D['stat']['start']}–{D['stat']['end']}, {D['stat']['dni']} dni, próby LES {mocks}")
    return bl


# ---------- 2. MPW
def knf_areas(bl):
    m = OrderedDict()
    for b in bl:
        if b["tryb"] != "LEKTURA" or not b.get("knf"):
            continue
        keys = []
        for tok in re.split(r"\s*[|/,;]\s*", b["knf"]):   # np. „1.10.1–4 | 1.10.5–8”, „3.1 / 9.3 / 1.4.3”, „przekrojowo”
            code = tok.split("–")[0]
            if not re.fullmatch(r"\d+(?:\.\d+)*", code):
                continue
            parts = code.split(".")
            k = ".".join(parts[:2]) if parts[0] == "1" and len(parts) > 1 else parts[0]
            if k not in keys:
                keys.append(k)
        for k in keys:
            a = m.setdefault(k, {"kod": k, "bloki": 0, "start": b["data"], "koniecd": b["data"]})
            a["bloki"] += 1; a["koniecd"] = b["data"]
    out = []
    for i, a in enumerate(m.values(), 1):
        name = KNF.get(a["kod"]) or ("Prawo" if a["kod"].startswith("1.") else "")
        out.append({"kol": i, "tytul": f"KNF {a['kod']}" + (f" — {name}" if name else ""), "waga": "", "bloki": a["bloki"], "start": a["start"], "koniecd": a["koniecd"]})
    return out


def mpw():
    bl = blocks(rows(MPW_CSV))
    sims = sorted({b["data"] for b in bl if b["tryb"] == "ARKUSZ"})
    test = {}
    for d in sims:
        m = re.search(r"(\d{2}\.\d{2}\.\d{4})", next(b["do_przeczytania"] for b in bl if b["data"] == d and b["tryb"] == "ARKUSZ"))
        if not m:
            raise SystemExit(f"MPW: arkusz {d} bez daty testu KNF")
        test[d] = m.group(1)
    lek = [b for b in bl if b["tryb"] == "LEKTURA"]
    D = OrderedDict(version=MPW_VERSION, bloki=bl, stat=stat(bl), mockCFA=sims, simTest=test, fpEnd=lek[-1]["data"], etapy=stages(bl), cfa=knf_areas(bl))
    if D["stat"]["end"] >= MPW_EXAM:
        raise SystemExit("MPW: bloki w dniu egzaminu lub po nim")
    dump("mpw.json", {"schema": 1, "generated_from": f"MASTER_SCHEDULE_MPW_2027_FINAL.csv (plan MPW 2027, {len(bl)} bloków, "
                      f"{D['stat']['start']}–{D['stat']['end']}) — {DEC}", "exam": MPW_EXAM, "examTime": MPW_EXAM_TIME, "D": D})
    print(f"mpw.json: {len(bl)} bloków, {D['stat']['start']}–{D['stat']['end']}, {D['stat']['dni']} dni, symulacje {sims}, koniec lektury {D['fpEnd']}")
    return bl


# ---------- 3–4. plan dnia
def span(bl, day):
    x = [b["godz"] for b in bl if b["data"] == day]
    return f"{min(x)[:5]}–{max(g[6:] for g in x)}" if x else None


def note_blocks(cfa_bl, mpw_bl, day):
    parts = [f"{n} {s}" for n, s in (("CFA", span(cfa_bl, day)), ("MPW", span(mpw_bl, day))) if s]
    return f"bloki {', '.join(parts)} ({DEC})" if parts else f"bez bloków nauki ({DEC})"


def variant_1903():
    t = load("day_template.json")
    v = json.loads(json.dumps(t["variants"]["d120_2003"]))   # dzień przed egzaminem (D-120) — blok MPW U 17:40–18:40 (60 min)
    v["decision"] = DEC
    for s in v["slots"]:
        s["id"] = s["id"].replace(".v120", ".v123")
        s["decision"] = DEC
        if s["from"] == "17:40":
            s["to"] = "18:40"
        if s["from"] == "18:33":
            s["from"] = "18:40"
    t["variants"]["d123_1903"] = v
    dump("day_template.json", t)


def week(cfa_bl, mpw_bl):
    w = load("week.json")
    w.pop("studyMoves", None)
    w.pop("mpwShift", None)
    bl, ex = w["blocks"], w["exceptions"]
    for d in THESIS_GONE:
        if bl.get(d, {}).get("kind") == "praca":
            del bl[d]
    if bl.get(OLD_EXAM, {}).get("kind") == "egzamin":   # dawny termin egzaminu MPW (21.03) — od 20.12.2026 21.03 to poranek pracy dyplomowej
        bl[MPW_EXAM] = {**bl.pop(OLD_EXAM), "decision": f"D-096, {DEC}"}
    for d in ("2026-12-25", "2026-12-26", "2026-12-27"):
        bl[d] = {**bl[d], "desc": f"Boże Narodzenie — wolne poza blokami nauki CFA i MPW ({DEC})"}
    for d in THESIS_MORNING + THESIS_FULL:
        assert d not in bl or bl[d]["kind"] == "praca", f"{d}: dzień zajęty ({bl[d]['kind']})"
        bl[d] = {"kind": "praca", "title": "Pisanie pracy dyplomowej",
                 "short": "Praca dyplomowa 8:00–11:03" if d in THESIS_MORNING else "Praca dyplomowa 8:00–15:23", "desc": "",
                 "decision": DEC, **({"until": "11:03"} if d in THESIS_MORNING else {})}
    # 05.06: egzamin końcowy studiów (online) w planie od 11:20 — rano praca dyplomowa; 21.06: obrona pracy dyplomowej, 22.06 bez obron
    assert bl[FINAL_EXAM]["kind"] == "studia", f"{FINAL_EXAM}: brak egzaminu końcowego"
    bl[FINAL_EXAM] = {**bl[FINAL_EXAM], "from": FINAL_EXAM_FROM, "short": "Studia — egzamin końcowy od 11:20",
                      "desc": "Studia podyplomowe — egzamin końcowy (online), w planie od 11:20 — rano praca dyplomowa", "decision": f"D-116, {DEC}"}
    assert bl.get(DEFENSE, {}).get("kind") in ("studia", "egzamin"), f"{DEFENSE}: brak obron w planie"
    bl[DEFENSE] = {"kind": "egzamin", "title": "Obrona pracy dyplomowej (studia podyplomowe)", "short": "Obrona pracy dyplomowej",
                   "desc": "Studia podyplomowe — obrona pracy dyplomowej (online)", "decision": f"D-116, {DEC}"}
    if bl.get(DEFENSE_ALT, {}).get("kind") == "studia":
        del bl[DEFENSE_ALT]
    w["blocks"] = dict(sorted(bl.items()))
    if "10–18.04.2027 08:00–11:03" not in w["blocks_decision"]:
        w["blocks_decision"] += ("; D-123: praca dyplomowa 10–18.04.2027 08:00–11:03 oraz po egzaminie CFA w weekendy bez studiów do 15.07.2027 "
                                 "08:00–15:23")
    if "D-123" not in w["blocks_decision"]:
        w["blocks_decision"] += ("; D-123: praca dyplomowa bez 19.12.2026 i weekendów stycznia (kolizja z blokami 08:00–11:03), "
                                 "egzamin MPW 20.03.2027 11:00")
    w["blocks_decision"] = (w["blocks_decision"].replace("bez studiów do 30.06.2027", "bez studiów do 15.08.2027")
                            .replace("bez studiów do 15.07.2027", "bez studiów do 15.08.2027")
                            .replace("praca dyplomowa 10–18.04.2027 08:00–11:03", "praca dyplomowa 21.03 i 10–18.04.2027 08:00–11:03")
                            .replace("praca dyplomowa bez 19.12.2026 i", "praca dyplomowa bez 19–20.12.2026 i"))
    if "obrona pracy dyplomowej" not in w["blocks_decision"]:
        w["blocks_decision"] += ("; D-123 (20.12.2026): 05.06.2027 — egzamin końcowy studiów od 11:20 (`from`), rano praca dyplomowa; "
                                 "06.06 — praca dyplomowa 08:00–15:23; 21.06 — obrona pracy dyplomowej (studia podyplomowe), 22.06 bez obron")
    work = w["work"]
    work["from"], work["leave"] = WORK_FROM, LEAVE
    work["decision"] = ("D-120: „Czas własny” 08:00–15:23 w dni robocze 2027 (poza świętami) → „Praca”; D-123: od 01.02.2027 (styczeń bez pracy), "
                        "wolne od pracy 19.03 i 10–12.05.2027 (`leave`)")
    ex.pop(MPW_EXAM, None)   # D-120 „dzień przed egzaminem” — 20.03 to teraz dzień egzaminu (zwykła sobota)
    nb = lambda d: note_blocks(cfa_bl, mpw_bl, d)
    ex["2026-12-24"]["note"] = f"Wigilia: bez treningu i sauny (D-121), dieta NT; {nb('2026-12-24')}"
    for d in ("2026-12-25", "2026-12-26", "2026-12-27"):
        ex[d]["note"] = f"Boże Narodzenie: bez treningu i zakupów (dieta NT); {nb(d)}"
    ex["2027-01-01"]["note"] = f"Nowy Rok: bez treningu (D-109), dieta NT; {nb('2027-01-01')}"
    ex["2027-02-20"] = {"decision": DEC, **FREE, "variant": "d120_2102", "doseTimes": {"20:15": "19:52"},   # kreatyna z posiłkiem po bloku (sobota: 20:15)
                        "note": f"Zjazd V i bloki CFA 16:40–19:40 — bez treningu (dieta NT, {DEC})"}
    ex["2027-03-19"] = {"decision": DEC, **FREE, "variant": "d123_1903",
                        "note": f"Dzień przed egzaminem MPW — wolne od pracy, bez treningu (dieta NT, {DEC})"}
    # praca dyplomowa w dni robocze po egzaminie CFA (święta z `work.holidays` — bez bloków)
    day, end, days = dt.date.fromisoformat(THESIS_WD_FROM), dt.date.fromisoformat(THESIS_WD_TO), []
    busy = {b["data"] for b in cfa_bl} | {b["data"] for b in mpw_bl}
    while day <= end:
        d = day.isoformat()
        if day.isoweekday() <= 5 and d not in work["holidays"] and d not in LEAVE and d not in THESIS_WD_SKIP:
            assert d not in busy, f"{d}: bloki nauki w dniu pracy dyplomowej"
            days.append(d)
            if day.isoweekday() == 4:   # czwartek: zakupy 15:30, bloki 16:00 / 17:00 / 18:00, sauna 19:05 (jak czwartki z blokami MPW)
                assert ex.get(d, {}).get("variant", "czwartek_st") == "czwartek_st", f"{d}: inny wariant dnia"
                ex[d] = {**ex.get(d, {}), "variant": "czwartek_st", "decision": DEC}
        day += dt.timedelta(days=1)
    for d in THESIS_DATE_TIMES:
        assert d not in busy and d not in days, f"{d}: dzień zajęty"
    w["thesis"] = {"decision": ("D-123: praca dyplomowa w dni robocze po egzaminie CFA (14.05–15.08.2027, bez świąt i 21.06 — obrona) — 3 bloki "
                                "dziennie w godzinach bloków nauki dni roboczych od 01.02, bez bloku 22:00; `dateTimes` — godziny dla daty "
                                "(05.06: poranek przed egzaminem końcowym studiów)"),
                   "title": "Pisanie pracy dyplomowej", "short": "Praca dyplomowa · 3 bloki", "times": THESIS_TIMES,
                   "dateTimes": THESIS_DATE_TIMES, "days": sorted(days + list(THESIS_DATE_TIMES))}
    w["exceptions"] = dict(sorted(ex.items()))
    dump("week.json", w)
    print(f"week.json: praca dyplomowa {sum(1 for v in w['blocks'].values() if v['kind'] == 'praca')} dni, egzamin MPW {MPW_EXAM}, "
          f"wyjątki 20.02 i 19.03, praca od {WORK_FROM}, wolne {LEAVE}; praca dyplomowa w dni robocze: {len(w['thesis']['days'])} dni")


if __name__ == "__main__":
    c = cfa()
    m = mpw()
    variant_1903()
    week(c, m)
