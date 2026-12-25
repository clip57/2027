#!/usr/bin/env python3
"""D-135: zdania o zdrowiu i wartości zależne od masy ciała z publicznych sekcji Rekompozycji → fragmenty {private:N} (N od 31).

Uruchomienie (jednorazowe, na danych sprzed D-135):
    python3 tools/extract/private_d135.py <uzupełnienie.json poza repozytorium>
Skrypt wskazuje wyłącznie MIEJSCA (ścieżka w rekomp.json, numery zdań) i ogólny wzorzec „g/kg” w tabelach — bez treści (D-035).
Wynik: src/data/rekomp.json ze znacznikami oraz plik uzupełnienia pakietu prywatnego (format 2027-private-supplement), który
użytkownik importuje w „Dane”; aplikacja dokłada go do zaimportowanego pakietu. Numery 1–30 bez zmian."""
import datetime, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import private_pack_lib as lib

SRC = os.path.join(lib.REPO, "src", "data", "rekomp.json")
FIRST = 31
SPLIT = re.compile(r"(?<=[.!?])(\s+)(?=[A-ZŁŚŻĆ{„(−\d])")
PER_KG = re.compile(r"(?<= · )\d+,\d+ g/kg$")          # komórki tabel makroskładników: „… g · … g/kg”
# (ścieżka od `sections`, pierwsze zdanie, ostatnie zdanie)
PLACES = [
    ("1/blocks/1/rows/0/1", 0, 0), ("1/blocks/5/items/0", 0, 0), ("1/blocks/5/items/2", 0, 0), ("1/blocks/7/text", 3, 5),
    ("1/blocks/8/text", 7, 7), ("2/blocks/8/text", 0, 1), ("2/blocks/8/text", 3, 3), ("2/blocks/11/rows/0/0", 0, 0),
    ("5/blocks/1/rows/6/4", 0, 0), ("10/blocks/6/text", 1, 1), ("11/blocks/3/rows/5/8", 0, 0), ("12/blocks/0/text", 0, 1),
    ("12/blocks/0/text", 3, 4), ("12/blocks/4/text", 1, 2), ("12/blocks/4/text", 4, 5), ("16/blocks/14/text", 6, 6),
    ("17/blocks/0/text", 0, 1), ("19/blocks/1/rows/0/0", 0, 0), ("22/blocks/0/items/1", 1, 1), ("22/blocks/0/items/6", 2, 2),
    ("23/blocks/1/text", 2, 2), ("23/blocks/3/text", 0, 1), ("23/blocks/11/text", 1, 1), ("23/blocks/18/text", 0, 0),
]


def main(out):
    data = json.load(open(SRC, encoding="utf8"))
    if data["private_fragments"] != FIRST - 1: sys.exit("rekomp.json ma już fragmenty D-135 — nic do zrobienia")
    frags = []

    def marker(text):
        if text not in frags: frags.append(text)
        return "{private:%d}" % (FIRST + frags.index(text))

    def at(path):
        *head, last = [int(k) if k.isdigit() else k for k in path.split("/")]
        o = data["sections"]
        for k in head: o = o[k]
        return o, last

    # od końca tekstu, żeby numery wcześniejszych zdań się nie przesuwały; numeracja znaczników i tak wynika z kolejności na liście
    cuts = {}
    for path, a, b in PLACES:
        o, k = at(path); p = SPLIT.split(o[k])           # zdanie, odstęp, zdanie, …
        body = "".join(p[2 * a:2 * b + 1])
        keep = re.match(r"(?:\{private:\d+\}\s*)*", body).group(0)   # znaczniki 1–30 na początku zdania zostają
        cuts.setdefault(path, []).append((a, b, keep, marker(body[len(keep):])))
    for path, list_ in cuts.items():
        o, k = at(path); p = SPLIT.split(o[k])
        for a, b, keep, m in sorted(list_, reverse=True): p[2 * a:2 * b + 1] = [keep + m]
        o[k] = "".join(p)
    for s in data["sections"]:
        for blk in s["blocks"]:
            for row in blk.get("rows") or []:
                row[:] = [PER_KG.sub(lambda m: marker(m.group(0)), c) for c in row]
    data["private_fragments"] = FIRST - 1 + len(frags)

    sup = {"format": "2027-private-supplement", "schema": 1, "created": datetime.date.today().isoformat(), "decision": "D-135",
           "sections": [{"id": "rek-priv", "title": "Rekompozycja — fragmenty z danymi osobowymi i medycznymi",
                         "blocks": [{"type": "p", "text": t, "marker": FIRST + i} for i, t in enumerate(frags)]}]}
    with open(out, "w", encoding="utf8") as f: json.dump(sup, f, ensure_ascii=False, indent=1)
    with open(SRC, "w", encoding="utf8") as f: f.write(json.dumps(data, ensure_ascii=False, **STYLE))
    print(f"fragmenty {FIRST}–{data['private_fragments']}; uzupełnienie: {out}")


STYLE = {}
if __name__ == "__main__":
    if len(sys.argv) != 2: sys.exit(__doc__)
    raw = open(SRC, encoding="utf8").read()
    STYLE = next((s for s in ({"separators": (",", ":")}, {"indent": 1}, {"indent": 2}, {}) if json.dumps(json.loads(raw), ensure_ascii=False, **s) == raw.rstrip("\n")), None)
    if STYLE is None: sys.exit("nieznany zapis rekomp.json")
    main(lib.refuse_repo(sys.argv[1]))
