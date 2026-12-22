"""Podzbiory fontów aplikacji — Inter (D-111) i „Horyzont Sans” (D-125) — odtwarzalne z opublikowanych pakietów npm.

Źródło: pakiet npm inter-ui@4.1.1 (Inter 4.001, OFL — public/fonts/OFL-Inter.txt), plik package/variable/InterVariable.woff2;
suma SHA-256 pakietu sprawdzana przed użyciem. Oś „opsz” ustalona na 14 (jak w dotychczasowych plikach z Google Fonts — te same
szerokości znaków i metryki), oś „wght” zostaje zmienna (100–900).

Wynik (nazwy i podział bez zmian — tools/build.mjs bierze wszystkie pliki z public/fonts):
- public/fonts/inter-latin.woff2 — wszystkie znaki Inter z zakresu `unicode-range` pierwszej reguły @font-face w src/ui/tokens.css
  (Latin-1, interpunkcja ogólna: ’ “ ” € … — także w tekstach wpisywanych przez użytkownika);
- public/fonts/inter-latin-ext.woff2 — Latin Extended-A (polskie i inne litery europejskie), rumuńskie ș ț, najczęstsze znaki
  łączące (tekst rozłożony NFD, np. wklejony z macOS: akcenty, daszek, tylda, kreska, ogonek, cedylla, przecinek dolny …) oraz znaki
  używane w źródłach aplikacji spoza zakresu łacińskiego, które Inter ma
  (strzałki, ≤ ≥ ≈ ≠, ✓, ⌘, indeksy górne …). Zakres `unicode-range` tej reguły w tokens.css skrypt zapisuje sam (dokładnie ten zbiór);
- tools/fonts.json — źródło, sumy plików, pokrycie i znaki wyświetlane fontem systemowym (emoji, znaki bez glifu w Inter);
  test tests/unit/fonts.test.mjs sprawdza, że każdy znak ze źródeł aplikacji jest w podzbiorze albo na tej liście.

Znaki z selektorem emoji (U+FE0F, np. „⚠️”) zostają przy foncie systemowym, nawet gdy Inter ma ich czarno-biały glif.

„Horyzont Sans” (wygląd „Horyzont”, D-125): podzbiór Mona Sans 2.000 z pakietu @fontsource-variable/mona-sans@5.3.1 (OFL —
public/fonts/OFL-MonaSans.txt). Licencja zastrzega nazwę „Mona”, więc wersja zmieniona nosi własną nazwę. Osie: wdth 87,5–125
(jeden krój w trzech szerokościach: tekst, nagłówki, duże liczby) i wght 400–800. Cyfry równej szerokości (tnum) mają w źródle
przekreślone zero — kreska jest osobnym konturem i jest usuwana, żeby zero wyglądało tak samo we wszystkich liczbach.
- public/fonts/horyzont-latin.woff2 — ASCII, znaki Latin-1 używane w tekstach, typografia; horyzont-latin-pl.woff2 — litery polskie
  spoza Latin-1. Pozostałe znaki (strzałki, ≤ ≥, ✓ …) — z „Inter” (rodzina zapasowa w --font).

Uruchomienie: python3 tools/fonts.py [inter-ui-4.1.1.tgz [fontsource-variable-mona-sans-5.3.1.tgz]]   (fonttools + brotli; bez
argumentów pakiety pobiera `npm pack`)."""
import hashlib, io, json, pathlib, re, subprocess, sys, tarfile, tempfile, unicodedata
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.varLib import instancer

ROOT = pathlib.Path(__file__).resolve().parents[1]
PKG, PKG_SHA = 'inter-ui@4.1.1', 'e392e4d71f18a7c1f23dfecd833d68fa05eeab41862686584e80fd2b5d87e9c0'
MEMBER = 'package/variable/InterVariable.woff2'
OPSZ = 14
FEATURES = ['kern', 'liga', 'calt', 'tnum', 'case', 'ccmp', 'locl', 'mark', 'mkmk']
EXT_BASE = [(0x0100, 0x017F), (0x0218, 0x021B), (0x0300, 0x0308), (0x030A, 0x030C), (0x0326, 0x0328)]   # Extended-B i rzadkie znaki łączące: +30 KB — pominięte
TOKENS = ROOT / 'src/ui/tokens.css'
FACES = ('inter-latin.woff2', 'inter-latin-ext.woff2', 'inter-display.woff2')
# D-113 (System 3.0 „Precision”): Inter Display — ten sam font, oś opsz 32 (krój tytułowy: ciaśniejszy, do nagłówków i dużych liczb),
# grubości 500–800; tylko znaki nagłówków i liczb (ASCII, Latin-1, polskie litery, typografia). Pozostałe znaki — z „Inter” (rodzina zapasowa).
DISPLAY_OPSZ, DISPLAY_WGHT = 32, (500, 800)
DISPLAY_CPS = set(range(0x20, 0x7F)) | set(range(0xA0, 0x100)) | {ord(c) for c in 'ĄąĆćĘęŁłŃńŚśŹźŻż–—‘’“”„…•·−→↑↓'}

# D-125: „Horyzont Sans” = podzbiór Mona Sans pod własną nazwą
MONA_PKG, MONA_SHA = '@fontsource-variable/mona-sans@5.3.1', '74394a44b776ea3dc418edd055b9354616cb8a8a333aff4a145140fb5743c9a9'
MONA_NAME, MONA_WDTH, MONA_WGHT = 'Horyzont Sans', (87.5, 100, 125), (400, 400, 800)
MONA_FACES = {   # plik wynikowy → (plik w pakiecie, znaki)
    'horyzont-latin.woff2': ('package/files/mona-sans-latin-wdth-normal.woff2',
                             set(range(0x20, 0x7F)) | {ord(c) for c in '\u00a0§«°±²³·»¼½ÄÉÓÖ×Üßàáâäçèéêëñóöü–—‘’“”„•…€™−'}),
    'horyzont-latin-pl.woff2': ('package/files/mona-sans-latin-ext-wdth-normal.woff2', {ord(c) for c in 'ĄąĆćĘęŁłŃńŚśŹźŻż'}),
}


def used_text():
    """Znaki ze źródeł aplikacji (ta sama reguła co w tests/unit/fonts.test.mjs)."""
    files = sorted(p for p in (ROOT / 'src').rglob('*') if p.is_file() and p.suffix in ('.js', '.css', '.html', '.json'))
    return ''.join(p.read_text(encoding='utf8') for p in files + [ROOT / 'public/manifest.webmanifest'])


def ignorable(ch):
    cp = ord(ch)   # sterujące, formatujące (ZWJ, BOM) i selektory wariantu (FE0F — znak emoji)
    return cp < 0x20 or cp == 0x7F or 0xFE00 <= cp <= 0xFE0F or unicodedata.category(ch) == 'Cf'


def parse_ranges(s):
    out = set()
    for part in re.findall(r'U\+([0-9A-Fa-f]+)(?:-([0-9A-Fa-f]+))?', s):
        a = int(part[0], 16); b = int(part[1], 16) if part[1] else a
        out.update(range(a, b + 1))
    return out


def fmt_ranges(cps):
    cps, out = sorted(cps), []
    i = 0
    while i < len(cps):
        j = i
        while j + 1 < len(cps) and cps[j + 1] == cps[j] + 1: j += 1
        out.append(f'U+{cps[i]:04X}' + (f'-{cps[j]:04X}' if j > i else ''))
        i = j + 1
    return ', '.join(out)


def face_rules(css):
    """Reguły @font-face z tokens.css: nazwa pliku → (zakres unicode-range, położenie tekstu zakresu)."""
    rules = {}
    for m in re.finditer(r'@font-face\s*\{[^}]*?url\("fonts/([^"]+)"\)[^}]*?unicode-range:\s*([^;]+);', css):
        rules[m.group(1)] = (m.group(2), m.span(2))
    return rules


def package(arg, pkg, want, members):
    """Pliki `members` z pakietu npm (plik .tgz z argumentu albo `npm pack`), po sprawdzeniu sumy SHA-256 pakietu."""
    if arg: data = pathlib.Path(arg).read_bytes()
    else:
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(['npm', 'pack', pkg, '--pack-destination', tmp, '--silent'], check=True, stdout=subprocess.DEVNULL)
            data = next(pathlib.Path(tmp).glob('*.tgz')).read_bytes()
    sha = hashlib.sha256(data).hexdigest()
    if sha != want: sys.exit(f'Suma SHA-256 pakietu {pkg} nie zgadza się: {sha}')
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as tar:
        return [tar.extractfile(m).read() for m in members]


def source_font(arg):
    font = TTFont(io.BytesIO(package(arg, PKG, PKG_SHA, [MEMBER])[0]), recalcTimestamp=False)   # bez bieżącej daty — wynik powtarzalny
    # usWin z granic pełnego fontu (jak w plikach Google Fonts) — bez przycinania wysokich znaków w Windows; przeglądarki używają
    # metryk typo (USE_TYPO_METRICS), identycznych z dotychczasowymi
    font['OS/2'].usWinAscent, font['OS/2'].usWinDescent = font['head'].yMax, -font['head'].yMin
    return font


def instance(var, opsz, wght=None):
    buf = io.BytesIO(); var.save(buf); buf.seek(0)
    f = TTFont(buf, recalcTimestamp=False)
    limits = {'opsz': opsz}
    if wght: limits['wght'] = wght
    f = instancer.instantiateVariableFont(f, limits)
    f.recalcTimestamp = False
    return f


def write_subset(font, cps, path):
    buf = io.BytesIO(); font.save(buf); buf.seek(0)
    f = TTFont(buf, recalcTimestamp=False)
    opts = subset.Options()
    opts.flavor, opts.layout_features, opts.hinting, opts.notdef_outline = 'woff2', FEATURES, False, True
    s = subset.Subsetter(opts); s.populate(unicodes=sorted(cps)); s.subset(f)
    f.flavor = 'woff2'; f.recalcTimestamp = False
    f.save(path)
    return set(f.getBestCmap())


def plain_zero(f, name='zero.tf'):
    """Zero równej szerokości bez kreski: ostatni (osobny) kontur usunięty z obrysu i z odchyleń osi."""
    g = f['glyf'][name]
    if g.numberOfContours != 3: sys.exit(f'{name}: oczekiwane 3 kontury (owal, światło, kreska), są {g.numberOfContours}')
    a, b = g.endPtsOfContours[1] + 1, g.endPtsOfContours[2] + 1
    g.coordinates = GlyphCoordinates(list(g.coordinates)[:a]); g.flags = g.flags[:a]
    g.endPtsOfContours, g.numberOfContours = g.endPtsOfContours[:2], 2
    g.recalcBounds(f['glyf'])
    for v in f['gvar'].variations.get(name, []): v.coordinates = v.coordinates[:a] + v.coordinates[b:]   # za punktami stoją 4 punkty metryk


def rename(f, name):
    """Własna nazwa (OFL: „Mona” to nazwa zastrzeżona); nota autorska i licencja bez zmian."""
    ps = name.replace(' ', '')
    for rec in f['name'].names:
        new = {1: name, 3: f'{f["name"].getDebugName(5)};{ps}', 4: name, 6: ps, 16: name, 25: ps}.get(rec.nameID)
        if new: rec.string = new


def mona(arg, out):
    got, version = {}, None
    for (name, (_, cps)), data in zip(MONA_FACES.items(), package(arg, MONA_PKG, MONA_SHA, [m for m, _ in MONA_FACES.values()])):
        f = instancer.instantiateVariableFont(TTFont(io.BytesIO(data), recalcTimestamp=False), {'wdth': MONA_WDTH, 'wght': MONA_WGHT})
        if 'zero.tf' in f.getGlyphOrder(): plain_zero(f)
        version = f['name'].getDebugName(5)
        rename(f, MONA_NAME)
        missing = cps - set(f.getBestCmap())
        if missing: sys.exit(f'{name}: brak glifów {[hex(c) for c in sorted(missing)]}')
        got[name] = write_subset(f, cps, out / name)
    return got, version


def main():
    var = source_font(sys.argv[1] if len(sys.argv) > 1 else None)
    font = instance(var, OPSZ)
    display = instance(var, DISPLAY_OPSZ, DISPLAY_WGHT)
    have = set(font.getBestCmap())
    css = TOKENS.read_text(encoding='utf8')
    rules = face_rules(css)
    want = {*FACES, *MONA_FACES}
    if set(rules) != want: sys.exit(f'tokens.css: oczekiwane reguły @font-face dla {sorted(want)}, są {sorted(rules)}')
    latin_range = parse_ranges(rules['inter-latin.woff2'][0])
    text = used_text()
    emoji = {ord(m.group(1)) for m in re.finditer(r'(.)️', text, re.S)}   # znak z selektorem emoji → font systemowy
    used = {ord(c) for c in text if not ignorable(c)} | {0x20}
    latin = (have & latin_range) - emoji
    ext = {cp for a, b in EXT_BASE for cp in range(a, b + 1)} | (used - latin_range)
    ext = (ext & have) - emoji - latin
    out = ROOT / 'public/fonts'
    got = {'inter-latin.woff2': write_subset(font, latin, out / 'inter-latin.woff2'),
           'inter-latin-ext.woff2': write_subset(font, ext, out / 'inter-latin-ext.woff2'),
           'inter-display.woff2': write_subset(display, (DISPLAY_CPS & set(display.getBestCmap())) - emoji, out / 'inter-display.woff2')}
    mona_got, mona_version = mona(sys.argv[2] if len(sys.argv) > 2 else None, out)
    # unicode-range reguły rozszerzonej = dokładnie zawartość pliku (bez spacji i U+0020 dokładanych przez fonttools)
    ext_range = fmt_ranges(got['inter-latin-ext.woff2'] - latin_range)
    disp_range = fmt_ranges(got['inter-display.woff2'] - {0x20} | {0x20})
    # zakresy w kolejności od końca pliku (zmiana długości tekstu nie przesuwa wcześniejszych położeń)
    for name, rng in sorted([('inter-latin-ext.woff2', ext_range), ('inter-display.woff2', disp_range), *((n, fmt_ranges(c)) for n, c in mona_got.items())], key=lambda x: -rules[x[0]][1][0]):
        a, b = rules[name][1]
        css = css[:a] + rng + css[b:]
    TOKENS.write_text(css, encoding='utf8')
    covered = got['inter-latin.woff2'] | got['inter-latin-ext.woff2']
    fallback = ''.join(chr(cp) for cp in sorted(used - covered))
    describe = lambda g: {n: {'sha256': hashlib.sha256((out / n).read_bytes()).hexdigest(), 'bytes': (out / n).stat().st_size,
                              'chars': len(g[n]), 'ranges': fmt_ranges(g[n])} for n in g}
    files, mona_files = describe(got), describe(mona_got)
    manifest = {'source': {'package': PKG, 'sha256': PKG_SHA, 'file': MEMBER, 'version': font['name'].getDebugName(5)},
                'axes': {'opsz': OPSZ, 'wght': '100–900', 'display': {'opsz': DISPLAY_OPSZ, 'wght': f'{DISPLAY_WGHT[0]}–{DISPLAY_WGHT[1]}'}}, 'features': FEATURES, 'files': files,
                'fallback': fallback, 'fallbackNote': 'znaki ze źródeł aplikacji wyświetlane fontem systemowym: emoji (także z U+FE0F) i znaki bez glifu w Inter',
                'horyzont': {'source': {'package': MONA_PKG, 'sha256': MONA_SHA, 'files': [m for m, _ in MONA_FACES.values()], 'version': mona_version}, 'name': MONA_NAME,
                             'axes': {'wdth': f'{MONA_WDTH[0]}–{MONA_WDTH[2]}', 'wght': f'{MONA_WGHT[0]}–{MONA_WGHT[2]}'}, 'files': mona_files}}
    (ROOT / 'tools/fonts.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    for n, x in {**files, **mona_files}.items(): print(f'{n}: {x["chars"]} znaków, {x["bytes"]} B')
    print(f'font systemowy: {len(fallback)} znaków; unicode-range (rozszerzony): {ext_range}')


if __name__ == '__main__':
    main()
