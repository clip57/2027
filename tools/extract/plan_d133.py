"""D-133 (decyzja użytkownika 25.12.2026) — plany CFA i MPW 2027 w wersji 7, z plików użytkownika; uruchamiać PO plan_d132.py (ostatni).

Użycie: plan_d133.py <mpw_v7.csv> <cfa_v7.csv> (pliki poza repozytorium). Wersja 7 to korekta treści wersji 5: strony i nazwy plików aktów (MPW),
wskazówki, temat bloku M283, jedna wskazówka CFA. Numery, identyfikatory, daty i godziny bloków są te same — skrypt to sprawdza,
dlatego `CFA_PLAN_VERSION` i `MPW_PLAN_VERSION` zostają, a odhaczenia liczą się dalej. Idempotentny.
"""
import plan_d132 as q

p = q.p
q.DEC = p.DEC = "D-133"
KEY = ("nr", "id", "data", "blok", "godz", "tryb")


def keys(name):
    return [tuple(b[k] for k in KEY) for b in p.load(name)["D"]["bloki"]]


if __name__ == "__main__":
    before = {n: keys(n) for n in ("cfa.json", "mpw.json")}
    texts = {n: (q.pathlib.Path(p.__file__).resolve().parents[2] / "src/data" / n).read_bytes() for n in before}
    c, m = q.cfa(), q.mpw()
    for n in before:
        if keys(n) != before[n]:
            for k, t in texts.items():
                (q.pathlib.Path(p.__file__).resolve().parents[2] / "src/data" / k).write_bytes(t)
            raise SystemExit(f"{n}: inny układ bloków — potrzebna nowa wersja planu (odhaczenia), pliki przywrócone")
    q.week(c, m)
