"""D-136 (decyzja użytkownika 26.12.2026) — plany CFA i MPW 2027 w wersji 9 oraz nowy plan pisania obu prac; uruchamiać PO plan_d133.py (ostatni).

Użycie: plan_d136.py <mpw_v9.csv> <cfa_v9.csv> (pliki użytkownika poza repozytorium).

1. CFA: 374 bloki, 27.12.2026–12.05.2027; MPW: 393 bloki, 27.12.2026–19.03.2027. Inny układ bloków niż w wersji 7 — `CFA_PLAN_VERSION` 19
   i `MPW_PLAN_VERSION` 4 w kodzie (dawne odhaczenia zostają w dzienniku, ale się nie liczą).
2. Pisanie (`week.thesis`): 362 bloki po 53 min — praca magisterska (rozdział próbny w styczniu, termin 15.02; całość 08.06–15.08, poprawki po uwagach
   promotora poza planem, termin 31.08) i praca dyplomowa ze studiów podyplomowych (17.05–07.06, termin 07.06; 20.06 — przygotowanie do obrony 21.06).
   Układ po zmianach użytkownika z 27.12.2026: całe dni z przerwą 11:20–12:13 (niedziele od 08.06: 09:10–15:23 z przerwą 12:20–13:13),
   dni robocze od 08.06 (także 21.06, po obronie) — dwa bloki 15:30 i 16:40, 04.06 bez bloków, 05.06 bloki po egzaminie (kończy się o 10:30), 30.05 dwa bloki od 14:30 (zjazd X do 14:23).
   Zastępuje plan D-123 w całości: także bloki weekendowe `praca` po 26.12.2026 znikają z `week.blocks` (dawne z grudnia zostają).
   Godziny: `times` wg dnia tygodnia, wyjątki w `dateTimes`; `stages` — od kiedy która praca i etap. Bez tematów prac — repozytorium jest publiczne.
3. Praca zarobkowa: luty–kwiecień i od czerwca; wolne 13.05 (egzamin CFA) i 17–31.05.
4. Zjazd III (09–10.01) odwołany. 23–24.01 „Wyjazd” (decyzja użytkownika 27.12.2026): w sobotę po dwóch porannych blokach, w niedzielę do 15:23; cztery bloki
   niedzieli przeniesione na 15:30, 16:40, 18:00 i 21:00 (`MOVED`), bez treningu.
Skrypt jest idempotentny; przerywa działanie przy każdej kolizji.
"""
import datetime as dt

import plan_d132 as q

p = q.p
q.DEC = p.DEC = DEC = "D-136"
SLOT = {"A": "08:00–08:53", "B": "09:10–10:03", "C": "10:10–11:03", "D": "11:20–12:13", "E": "12:20–13:13", "F": "13:30–14:23", "G": "14:30–15:23",
        "H": "15:30–16:23", "I": "16:40–17:33", "X": "21:00–21:53", "P": "16:00–16:53", "S": "17:00–17:53", "V": "18:00–18:53"}
TIMES = {1: "HI", 2: "HI", 3: "HI", 4: "HI", 5: "HI", 6: "ABCEFG", 7: "BCDFG"}   # od 08.06
FULL = "ABCEFGH"   # cały dzień 08:00–16:23 z przerwą 11:20–12:13
OLD = "2026-12-27"   # wcześniejsze poranki pisania (D-120) są historią


def dates(a, b):
    d, z = dt.date.fromisoformat(a), dt.date.fromisoformat(b)
    while d <= z:
        yield d.isoformat(), d.isoweekday()
        d += dt.timedelta(days=1)


def writing(holidays):
    plan = {}
    for d, wd in dates("2027-01-04", "2027-01-29"):
        if wd <= 5 and d not in holidays:
            plan[d] = "DEF" if wd == 5 else "DE"
    for d, _ in dates("2027-05-17", "2027-05-31"):
        if d not in ("2027-05-29", "2027-05-30"):   # zjazd X
            plan[d] = FULL
    plan.update({"2027-05-30": "GH", "2027-06-01": "HI", "2027-06-02": "HI", "2027-06-03": "PSV", "2027-06-05": "DEFGH", "2027-06-06": FULL, "2027-06-07": "H"})
    plan.update({d: TIMES[wd] for d, wd in dates("2027-06-08", "2027-08-15")})
    plan["2027-06-19"] = "ABCE"   # sobota przed obroną: cztery bloki (decyzja użytkownika)
    plan["2027-06-20"] = TIMES[6]   # niedziela przed obroną: przygotowanie w godzinach soboty
    return plan


STAGES = [   # od kiedy (data i godzina bloku), która praca, etap
    ("2027-01-04 11:20", "mgr", "Rozdział próbny: źródła i szkic"),
    ("2027-01-08 12:20", "mgr", "Rozdział próbny: tekst"),
    ("2027-01-28 11:20", "mgr", "Rozdział próbny: scalenie, przypisy, wysyłka"),
    ("2027-05-17 08:00", "pod", "Zebranie danych"),
    ("2027-05-18 12:20", "pod", "Część opisowa"),
    ("2027-05-20 12:20", "pod", "Analiza i obliczenia"),
    ("2027-05-31 15:30", "pod", "Wstęp i wnioski"),
    ("2027-06-05 12:20", "pod", "Redakcja: przypisy, tabele, zgodność liczb"),
    ("2027-06-06 15:30", "pod", "Wersja końcowa i złożenie"),
    ("2027-06-08 15:30", "mgr", "Rozdział III: dane"),
    ("2027-06-12 08:00", "mgr", "Rozdział I"),
    ("2027-06-14 15:30", "mgr", "Rozdział III: dane"),
    ("2027-06-19 08:00", "mgr", "Rozdział I"),
    ("2027-06-20 08:00", "pod", "Prezentacja i próba obrony"),
    ("2027-06-21 15:30", "mgr", "Rozdział III: dane"),
    ("2027-06-26 08:00", "mgr", "Rozdział I"),
    ("2027-06-28 15:30", "mgr", "Rozdział III: dane i obliczenia"),
    ("2027-07-03 08:00", "mgr", "Rozdział I"),
    ("2027-07-05 15:30", "mgr", "Rozdział III"),
    ("2027-07-21 15:30", "mgr", "Rozdział IV"),
    ("2027-08-07 14:30", "mgr", "Wstęp i zakończenie"),
    ("2027-08-10 16:40", "mgr", "Redakcja całości"),
    ("2027-08-15 10:10", "mgr", "Wersja dla promotora"),
]


TRIP_DAYS = ("2027-01-23", "2027-01-24")
# niedziela 24.01: bloki poranne po powrocie z wyjazdu (kolejność i treść bez zmian)
MOVED = {"08:00–08:53": ("N", "15:30–16:23"), "09:10–10:03": ("Q", "16:40–17:33"), "10:10–11:03": ("V", "18:00–18:53"), "11:20–12:13": ("X", "21:00–21:53")}


def trip_blocks():
    m = p.load("mpw.json")
    day = [b for b in m["D"]["bloki"] if b["data"] == TRIP_DAYS[1]]
    assert [b["godz"] for b in day] == list(MOVED), "24.01: inne bloki niż w planie v9"
    for b in day:
        b["blok"], b["godz"] = MOVED[b["godz"]]
    p.dump("mpw.json", m)
    return m["D"]["bloki"]


def week(cfa_bl, mpw_bl):
    w = p.load("week.json")
    wb, work, ex = w["blocks"], w["work"], w["exceptions"]
    # praca zarobkowa
    may = [d for d, wd in dates("2027-05-17", "2027-05-31") if wd <= 5 and d not in work["holidays"]]
    work["leave"] = sorted({*work["leave"], "2027-05-13", *may})
    work["decision"] = ("D-120: „Czas własny” 08:00–15:23 w dni robocze 2027 (poza świętami) → „Praca”; D-123: od 01.02.2027 (styczeń bez pracy), wolne od pracy "
                        "19.03 i 10–12.05.2027 (`leave`); D-136: wolne także 13.05 (egzamin CFA) i 17–31.05.2027")
    # zjazd III odwołany; 23–24.01 wyjazd (decyzja użytkownika 27.12.2026): sobota po blokach porannych, niedziela do 15:23; bez treningu
    for d in ("2027-01-09", "2027-01-10"):
        wb.pop(d, None)
    trip = {"kind": "wyjazd", "title": "Wyjazd", "desc": "", "decision": DEC}
    wb["2027-01-23"] = {**trip, "short": "Wyjazd od 10:03", "from": "10:03", "until": "23:00"}
    wb["2027-01-24"] = {**trip, "short": "Wyjazd do 15:23", "from": "07:00", "until": "15:23"}
    for d in TRIP_DAYS:
        ex[d] = {"decision": DEC, "dayType": "free", "session": None, "sessionName": "Bez treningu", "sauna": 0, "diet": "NT", "variant": None,
                 "note": f"Wyjazd: bez treningu (dieta NT, {DEC})"}
    # pisanie
    for d in [d for d, b in wb.items() if b["kind"] == "praca" and d >= OLD]:
        del wb[d]
    wb["2027-06-05"].pop("from", None)   # egzaminy kończą się o 10:30 (decyzja użytkownika); zajęty slot 10:10–11:03, początek w planie 08:00
    wb["2027-06-05"].update(short="Studia — egzamin końcowy do 10:30", desc="Studia podyplomowe — egzamin końcowy (online), do 10:30", until="11:03", decision=DEC)
    wb["2027-05-30"].update(short="Studia 8:00–14:23", until="14:23", decision=DEC)   # od 14:30 pisanie
    note = "; D-136: weekendy z pracą dyplomową od 27.12.2026 przeniesione do `thesis`"
    if note not in w["blocks_decision"]:
        w["blocks_decision"] += note
    plan = writing(work["holidays"])
    wd = {d: dt.date.fromisoformat(d).isoweekday() for d in plan}
    w["thesis"] = {
        "decision": "D-136: pisanie pracy magisterskiej i pracy dyplomowej (studia podyplomowe), 362 bloki po 53 min; `times` — godziny wg dnia tygodnia, "
                    "`dateTimes` — godziny dla daty, `stages` — od kiedy która praca i etap",
        "parts": {"mgr": {"title": "Pisanie pracy magisterskiej", "short": "Praca magisterska"},
                  "pod": {"title": "Pisanie pracy dyplomowej", "short": "Praca dyplomowa"}},
        "deadlines": [{"id": "rozdzial", "date": "2027-02-15", "part": "mgr", "text": "Rozdział próbny pracy magisterskiej"},
                      {"id": "dyplomowa", "date": "2027-06-07", "part": "pod", "text": "Złożenie pracy dyplomowej"},
                      {"id": "magisterska", "date": "2027-08-31", "part": "mgr", "text": "Złożenie pracy magisterskiej"}],
        "stages": [{"from": a, "part": b, "text": c} for a, b, c in STAGES],
        "times": {str(k): [SLOT[x] for x in v] for k, v in TIMES.items()},
        "dateTimes": {d: [SLOT[x] for x in v] for d, v in plan.items() if v != TIMES[wd[d]]},
        "days": sorted(plan)}
    # czwartki z blokami 16:00 / 17:00 / 18:00 — wariant z zakupami o 15:30; pozostałe czwartki po egzaminie CFA — zwykły tydzień
    for d in [d for d, x in ex.items() if d > "2027-05-13" and x.get("variant") == "czwartek_st"]:
        del ex[d]
    for d, v in plan.items():
        if v == "PSV":
            assert d not in ex, d
            ex[d] = {"variant": "czwartek_st", "decision": DEC}
    # notatki dni z godzinami bloków
    nb = lambda d: p.note_blocks(cfa_bl, mpw_bl, d)
    ex["2026-12-24"]["note"] = f"Wigilia: bez treningu i sauny (D-121), dieta NT; {nb('2026-12-24')}"
    for d in ("2026-12-25", "2026-12-26", "2026-12-27"):
        ex[d]["note"] = f"Boże Narodzenie: bez treningu i zakupów (dieta NT); {nb(d)}"
    ex["2027-01-01"]["note"] = f"Nowy Rok: bez treningu (D-109), dieta NT; {nb('2027-01-01')}"
    ex["2027-02-20"]["note"] = f"Zjazd V i bloki nauki 16:40–19:40 — bez treningu (dieta NT, {DEC})"
    assert p.span(cfa_bl + mpw_bl, "2027-02-20") == "16:40–19:40"
    w["blocks"] = dict(sorted(wb.items()))
    w["exceptions"] = dict(sorted(ex.items()))
    # kolizje: bloki nauki i pisania między sobą, ze studiami, egzaminami i pracą zarobkową
    m = lambda t: int(t[:2]) * 60 + int(t[3:])
    day = {}
    for b in cfa_bl + mpw_bl:
        day.setdefault(b["data"], []).append((b["godz"], b["id"], False))
    for d, v in plan.items():
        day.setdefault(d, []).extend((SLOT[x], "pisanie", True) for x in v)
    for d, l in day.items():
        l = sorted((m(g[:5]), m(g[6:]), i, t) for g, i, t in l)
        for a, b in zip(l, l[1:]):
            assert a[1] <= b[0], f"{d}: {a[2]} nachodzi na {b[2]}"
        x = wb.get(d)
        if x and x["kind"] != "wolne":
            for f, t, i, _ in l:
                assert not (f < m(x.get("until", "15:23")) and t > m(x.get("from", "08:00"))), f"{d} {i}: w godzinach „{x['short']}”"
        if not x and d >= work["from"] and dt.date.fromisoformat(d).isoweekday() <= 5 and d not in work["holidays"] + work["leave"]:
            assert l[0][0] >= m(work["slotTo"]), f"{d} {l[0][2]}: w godzinach pracy"
    sim = {}
    for b in mpw_bl:
        if b["tryb"] == "ARKUSZ":
            sim.setdefault(b["data"], []).append(b["godz"])
    want = {"2027-02-21": "16:40–19:40", "2027-02-27": "11:20–14:20", "2027-03-06": "11:20–14:30", "2027-03-13": "11:20–14:30", "2027-03-17": "16:40–19:40"}
    got = {d: f"{min(g)[:5]}–{max(x[6:] for x in g)}" for d, g in sim.items()}
    assert got == want, f"symulacje MPW: {got} — inne niż w wariantach dnia (D-120, D-132)"
    p.dump("week.json", w)
    n = sum(map(len, plan.values()))
    print(f"week.json: pisanie {n} bloków, {len(plan)} dni, {n * 53 // 60} h {n * 53 % 60} min; bez kolizji")


if __name__ == "__main__":
    c, _ = q.cfa(), q.mpw()
    week(c, trip_blocks())
