#!/usr/bin/env python3
"""Generator dokumentów planu (D-122): PDF A4 w stylu aplikacji + CSV, bez dat kalendarza (wzorzec tygodniowy).

Użycie:
  python3 tools/pdf/make.py --out <katalog poza repozytorium> [--care plik] [--doses plik] [--private plik] [dokument …]

Dokumenty: trening, dieta, rekompozycja, bezpieczenstwo, mealprep, pielegnacja, suplementacja (domyślnie wszystkie).
Pliki użytkownika (opcjonalne, NIGDY w repozytorium):
  --care     plan pielęgnacji (format 2027-care) — bez niego dokument „pielegnacja” jest pomijany;
  --doses    dawki prywatne (format 2027-private-doses) — dopisywane do „suplementacja”;
  --private  pakiet prywatny (format 2027-private) — wypełnia fragmenty prywatne „rekompozycja” i „mealprep”.
Dokumenty z plikami użytkownika zawierają dane prywatne — dlatego --out musi wskazywać katalog poza repozytorium.

Opcja --report <plik.json> zapisuje raport (tekst dokumentów, błędy JS, daty) — używa go test tests/e2e/pdf_smoke.py.
Kroki: esbuild (pakiet przeglądarkowy z modułów aplikacji, tools/pdf/entry.mjs) → Chromium (Playwright dla Pythona) → PDF + CSV
(UTF-8 z BOM, separator „;”). Daty utworzenia w metadanych PDF są zerowane. Kod wyjścia 1: błąd JS na stronie
albo data kalendarza (dd.mm, dd.mm.rrrr, rrrr-mm-dd) w tekście dokumentu lub CSV.
"""
import argparse
import json
import pathlib
import re
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = ROOT / 'tools' / 'pdf'
DOCS = [
    ('trening', 'Plan treningu', 'Plan_treningu.pdf'),
    ('dieta', 'Plan diety', 'Plan_diety.pdf'),
    ('rekompozycja', 'Plan rekompozycji', 'Plan_rekompozycji.pdf'),
    ('bezpieczenstwo', 'Bezpieczeństwo żywności', 'Bezpieczenstwo_zywnosci.pdf'),
    ('mealprep', 'Meal Prep', 'Meal_Prep.pdf'),
    ('pielegnacja', 'Plan pielęgnacji', 'Plan_pielegnacji.pdf'),
    ('suplementacja', 'Suplementacja', 'Suplementacja.pdf'),
]
FORMATS = {'care': '2027-care', 'doses': '2027-private-doses', 'private': '2027-private'}
FONTS = [('inter-latin.woff2', 'U+0000-00FF, U+2000-206F, U+2191-2193, U+2212'), ('inter-latin-ext.woff2', 'U+0100-024F, U+0300-036F, U+2190-21FF, U+2200-22FF, U+2300-25FF, U+2700-27BF')]
# Data kalendarza: dd.mm(.rrrr) z poprawnym dniem i miesiącem (nie fragment dłuższej liczby, np. DOI) albo rrrr-mm-dd
STRICT = re.compile(r'(?<![\d.,])(0?[1-9]|[12]\d|3[01])\.(0[1-9]|1[0-2])(?:\.(?:\d{4}|\d{2}))?(?![\d,]|\.\d)|\b20\d{2}-\d{2}-\d{2}\b')


def load(path, kind):
    if not path:
        return None
    obj = json.loads(pathlib.Path(path).read_text(encoding='utf-8'))
    if obj.get('format') != FORMATS[kind]:
        sys.exit(f'--{kind}: oczekiwany format „{FORMATS[kind]}”, a jest „{obj.get("format")}”')
    return obj


def cell(v):
    s = '' if v is None else str(v)
    return '"' + s.replace('"', '""') + '"' if re.search(r'[";\r\n]', s) else s


def strip_dates(pdf: pathlib.Path):
    """Zeruje /CreationDate i /ModDate (ta sama długość — tablica xref zostaje poprawna)."""
    b = pdf.read_bytes()
    b2 = re.sub(rb'/(CreationDate|ModDate)\s*\((D:[^)]*)\)', lambda m: m.group(0).replace(m.group(2), b' ' * len(m.group(2))), b)
    if b2 != b:
        pdf.write_bytes(b2)


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('--out', required=True, help='katalog wyjściowy (poza repozytorium)')
    ap.add_argument('--care'); ap.add_argument('--doses'); ap.add_argument('--private')
    ap.add_argument('--report', help='plik JSON z raportem (tekst dokumentów, błędy, daty) — dla testów')
    ap.add_argument('docs', nargs='*', help='nazwy dokumentów (domyślnie wszystkie)')
    a = ap.parse_args()
    out = pathlib.Path(a.out).resolve()
    if out == ROOT or ROOT in out.parents:
        sys.exit('--out: katalog wyjściowy musi być poza repozytorium (dokumenty mogą zawierać dane prywatne)')
    names = [d[0] for d in DOCS]
    bad = [d for d in a.docs if d not in names]
    if bad:
        sys.exit(f'Nieznane dokumenty: {", ".join(bad)} (dostępne: {", ".join(names)})')
    care, doses, pack = load(a.care, 'care'), load(a.doses, 'doses'), load(a.private, 'private')
    payload = {'pielegnacja': care, 'suplementacja': doses, 'rekompozycja': pack, 'mealprep': pack}
    todo = [d for d in DOCS if (not a.docs or d[0] in a.docs)]
    if any(d[0] == 'pielegnacja' for d in todo) and care is None:
        print('pielegnacja: pominięto — brak pliku planu (--care)')
        todo = [d for d in todo if d[0] != 'pielegnacja']
    out.mkdir(parents=True, exist_ok=True)
    fails = 0
    report = {}
    with tempfile.TemporaryDirectory(prefix='p2027-pdf-') as tmp:
        tmp = pathlib.Path(tmp)
        subprocess.run([str(ROOT / 'node_modules' / '.bin' / 'esbuild'), str(HERE / 'entry.mjs'), '--bundle', '--format=iife', '--platform=browser',
                        '--target=chrome120', '--charset=utf8', '--log-level=warning', f'--outfile={tmp / "bundle.js"}'], check=True, cwd=ROOT)
        faces = ''.join(f'@font-face{{font-family:"Inter App";font-weight:100 900;src:url("{(ROOT / "public" / "fonts" / f).as_uri()}") format("woff2");unicode-range:{r};}}' for f, r in FONTS)
        css = faces + (HERE / 'doc.css').read_text(encoding='utf-8')
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for name, title, file in todo:
                page_file = tmp / f'{name}.html'
                page_file.write_text(f'<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>{title}</title><style>{css}</style></head>'
                                     '<body><main id="doc"></main><script src="bundle.js"></script></body></html>', encoding='utf-8')
                ctx = browser.new_context(locale='pl-PL', timezone_id='Europe/Warsaw')
                pg = ctx.new_page()
                errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
                pg.goto(page_file.as_uri())
                res = pg.evaluate('([n, p]) => window.DOC.build(n, p)', [name, payload.get(name)])
                pg.evaluate('() => document.fonts.ready.then(() => true)')
                pg.emulate_media(media='print')
                footer = ('<div style="width:100%;font-family:Inter,sans-serif;font-size:7.5px;color:#7a7f8c;padding:0 13mm;display:flex;justify-content:space-between;">'
                          f'<span>{title}</span><span>strona <span class="pageNumber"></span> z <span class="totalPages"></span></span></div>')
                pg.pdf(path=str(out / file), print_background=True, prefer_css_page_size=True, display_header_footer=True,
                       header_template='<span></span>', footer_template=footer)
                strip_dates(out / file)
                csvs = pg.evaluate('([n, p, info]) => window.DOC.csv(n, p, info)', [name, payload.get(name), res.get('info')])
                texts = [res['text']]
                for f, rows in csvs.items():
                    (out / f).write_text('\ufeff' + '\r\n'.join(';'.join(cell(c) for c in r) for r in rows) + '\r\n', encoding='utf-8', newline='')
                    texts.append('\n'.join(' '.join('' if c is None else str(c) for c in r) for r in rows))
                ctx.close()
                dates = [m.group(0) for t in texts for m in STRICT.finditer(t)]
                print(f'{file}: {len(res["text"])} znaków; CSV: {", ".join(csvs) or "—"}; błędy JS: {len(errs)}; daty: {len(dates)}')
                for e in errs[:5]:
                    print(f'   błąd JS: {e}')
                if dates:
                    print(f'   daty kalendarza w treści: {", ".join(sorted(set(dates))[:10])}')
                fails += bool(errs) + bool(dates)
                report[name] = {'file': file, 'csv': list(csvs), 'errors': errs, 'dates': dates, 'text': res['text']}
            browser.close()
    if a.report:
        pathlib.Path(a.report).write_text(json.dumps(report, ensure_ascii=False), encoding='utf-8')
    print(f'Katalog: {out}')
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())
