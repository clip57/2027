"""Test dymny generatora dokumentów (tools/pdf/make.py, D-122) — wyłącznie na danych syntetycznych z fixtures.py.
Sprawdza: wszystkie 7 dokumentów i ich CSV powstają bez błędów JS i bez dat kalendarza, fragmenty pakietu prywatnego
i dawki prywatne trafiają do dokumentów, bez pliku pielęgnacji dokument jest pomijany, katalog w repozytorium jest odrzucany,
metadane PDF bez dat utworzenia.
Uruchomienie: python3 tests/e2e/pdf_smoke.py   (wymaga npm ci — esbuild; kod wyjścia 1 przy błędach)
"""
import datetime as dt, json, pathlib, re, subprocess, sys, tempfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import fixtures  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
MAKE = [sys.executable, str(ROOT / 'tools' / 'pdf' / 'make.py')]
PH = json.loads((ROOT / 'src/data/phases.json').read_text(encoding='utf8'))
fails = []


def check(cond, msg):
    print(('  ✓ ' if cond else '  ✗ ') + msg)
    if not cond:
        fails.append(msg)


def run(*args):
    return subprocess.run(MAKE + list(args), cwd=ROOT, capture_output=True, text=True)


tmp = pathlib.Path(tempfile.mkdtemp(prefix='p2027-pdf-test-'))
# plan pielęgnacji: teksty syntetyczne zawierają daty (np. „do 06.12”) — w dokumencie dat być nie może, więc z tekstów je usuwamy
care = json.loads(re.sub(r' (?:do|od) \d{2}\.\d{2}', '', json.dumps(fixtures.synthetic_care_plan(), ensure_ascii=False)))
zero = dt.date.fromisoformat(PH.get('zero') or PH['start'])
day = lambda n: (zero + dt.timedelta(days=n)).isoformat()
doses = {'format': '2027-private-doses', 'version': 1, 'doses': [
    {'id': 't.a1', 'time': '09:00', 'name': '[DANE TESTOWE] Lek A', 'label': '1 tabl.', 'from': day(1), 'until': day(7)},
    {'id': 't.a2', 'time': '09:00', 'name': '[DANE TESTOWE] Lek A', 'label': '2 tabl.', 'from': day(8)},
    {'id': 't.b1', 'time': '22:00', 'name': '[DANE TESTOWE] Lek B', 'label': '1 kaps.', 'from': day(1)}]}
files = {}
for key, obj in (('care', care), ('doses', doses), ('private', fixtures.synthetic_private_pack())):
    files[key] = tmp / f'{key}.json'
    files[key].write_text(json.dumps(obj, ensure_ascii=False), encoding='utf8')

print('# Pełny zestaw (pakiet prywatny, plan pielęgnacji, dawki prywatne)')
out, rep = tmp / 'out', tmp / 'report.json'
r = run('--out', str(out), '--care', str(files['care']), '--doses', str(files['doses']), '--private', str(files['private']), '--report', str(rep))
print(r.stdout.strip())
check(r.returncode == 0, f'kod wyjścia 0 (jest {r.returncode}) {r.stderr.strip()[-400:]}')
R = json.loads(rep.read_text(encoding='utf8')) if rep.exists() else {}
check(len(R) == 7, f'7 dokumentów w raporcie (jest {len(R)})')
for name, d in R.items():
    pdf = out / d['file']
    b = pdf.read_bytes() if pdf.exists() else b''
    pages = len(re.findall(rb'/Type\s*/Page[^s]', b))
    check(b.startswith(b'%PDF') and pages > 0, f'{d["file"]}: PDF, stron {pages}')
    check(not d['errors'] and not d['dates'], f'{name}: bez błędów JS i dat ({d["errors"][:2]} {d["dates"][:5]})')
    check(not re.search(rb'/(CreationDate|ModDate)\s*\(D:\d', b), f'{name}: metadane bez dat utworzenia')
    check(not re.search(r'\b(undefined|NaN|\[object)', d['text']), f'{name}: bez artefaktów (undefined/NaN/[object])')
    for f in d['csv']:
        c = (out / f).read_bytes()
        check(c.startswith(b'\xef\xbb\xbf') and c.count(b'\r\n') >= 2, f'{f}: CSV z BOM i wierszami')
rk, mp = R.get('rekompozycja', {}).get('text', ''), R.get('mealprep', {}).get('text', '')
check('[DANE TESTOWE] sekcja 1' not in rk and '[DANE TESTOWE] nagłówek' in rk and '[DANE TESTOWE] fragment' in rk,
      'rekompozycja: sekcje 1/21 i fragmenty {private:N} z pakietu prywatnego')
check('fragment w pakiecie prywatnym' not in rk, 'rekompozycja: bez znaczników braku pakietu')
check('Dokument prywatny' in rk and 'Dokument prywatny' in mp, 'rekompozycja i meal prep: ostrzeżenie „Dokument prywatny” na okładce')
sp = R.get('suplementacja', {}).get('text', '')
check('[DANE TESTOWE] Lek A' in sp and '[DANE TESTOWE] Lek B' in sp and 'Dokument prywatny' in sp, 'suplementacja: dawki prywatne i ostrzeżenie')
check('[DANE TESTOWE] Produkt A' in R.get('pielegnacja', {}).get('text', ''), 'pielęgnacja: produkty z pliku planu')

print('# Bez plików użytkownika')
out2, rep2 = tmp / 'out2', tmp / 'report2.json'
r = run('--out', str(out2), '--report', str(rep2), 'rekompozycja', 'pielegnacja', 'suplementacja')
R2 = json.loads(rep2.read_text(encoding='utf8')) if rep2.exists() else {}
check(r.returncode == 0 and 'pominięto' in r.stdout and set(R2) == {'rekompozycja', 'suplementacja'}, 'pielęgnacja pominięta bez --care, pozostałe bez błędów')
check('fragment w pakiecie prywatnym' in R2.get('rekompozycja', {}).get('text', '') and 'Dokument prywatny' not in R2.get('rekompozycja', {}).get('text', ''),
      'rekompozycja bez pakietu: fragmenty oznaczone kłódką, bez ostrzeżenia')
check('Dokument prywatny' not in R2.get('suplementacja', {}).get('text', ''), 'suplementacja bez dawek prywatnych: bez ostrzeżenia')

print('# Ochrona repozytorium')
r = run('--out', str(ROOT / 'dist' / 'pdf-test'), 'dieta')
check(r.returncode != 0 and not (ROOT / 'dist' / 'pdf-test').exists(), 'katalog wyjściowy w repozytorium odrzucony')
r = run('--out', str(tmp / 'x'), '--care', str(files['doses']), 'pielegnacja')
check(r.returncode != 0, 'plik o złym formacie odrzucony')

print('\nWYNIK:', 'OK' if not fails else f'{len(fails)} błędów')
sys.exit(1 if fails else 0)
