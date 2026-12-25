"""D-125 „Horyzont”: przełącznik stylu, niebo i horyzont, kontrast tekstu liczony Z PIKSELI (axe nie ocenia tekstu na gradientach).
Uruchomienie: python3 tests/e2e/horyzont.py [przelacznik] [kontrast-390] [kontrast-1280] [miesci]   (bez argumentów — te cztery części; po trzy przeglądarki
naraz) albo `webkit` — przełącznik i rysowanie nieba w silniku Safari (zadanie `webkit` w CI). Wymaga numpy i pillow. Dane syntetyczne."""
import asyncio, datetime as dt, io, os, pathlib, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fixtures
from pamiec import przeladuj
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'dist/single/2027.html').as_uri()
results = []
def ok(c, m): results.append((bool(c), m)); print(('OK  ' if c else 'BŁĄD'), m, flush=True)
def at(y, mo, d, h=9, mi=0): return dt.datetime(y, mo, d, h, mi, tzinfo=dt.timezone(dt.timedelta(hours=1)))

ROUTES = ['mpw', 'cfa', 'cfa?v=harmonogram', 'mpw?v=kalendarz', 'mpw?v=plan', 'mpw?v=log', 'praca', 'trening', 'trening?v=stat', 'trening?v=historia', 'dieta', 'suplementy', 'zapasy', 'mealprep', 'pielegnacja', 'pielegnacja?v=tydzien',
  'pielegnacja?v=produkty', 'pielegnacja?v=plan', 'kalendarz', 'rekompozycja', 'bezpieczenstwo', 'bezpieczenstwo?m=tabela', 'bezpieczenstwo?m=poradnik', 'dane', 'wiecej', 'ustawienia', 'dzis?v=pomiary', 'dzis?v=sprawy', 'dzis?v=tydzien', 'dzis?d=2027-01-14', 'mpw?v=fokus', 'trening?v=fokus&d=2027-01-12']
SKY = ['00:30', '07:10', '07:40', '09:00', '12:00', '15:40', '16:15', '17:00', '21:30']   # „Dziś” o porach z różnym niebem: noc, zmierzch, wschód, dzień, zachód

# Teksty w kadrze: prostokąty wierszy, kolor (sRGB z płótna), krycie przodków, wielkość i grubość pisma
TEXTS = r"""() => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const c = cv.getContext('2d', { willReadFrequently: true }), memo = new Map();
  const rgb = s => { if (!memo.has(s)) { c.clearRect(0, 0, 1, 1); c.fillStyle = s; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; memo.set(s, [d[0], d[1], d[2], d[3] / 255]); } return memo.get(s); };
  // widoczny wycinek: przodkowie z przewijaniem lub obcięciem (np. przewijana lista w pasku bocznym) — tekst poza nim nie jest na ekranie
  const cuts = new Map(), cut = e => { if (!e || e === document.body) return [-1e9, 1e9]; if (!cuts.has(e)) { const [a, b] = cut(e.parentElement), s = getComputedStyle(e).overflowY, r = e.getBoundingClientRect(); cuts.set(e, s === 'visible' || e.classList.contains('app') || e.id === 'main' ? [a, b] : [Math.max(a, r.top), Math.min(b, r.bottom)]); } return cuts.get(e); };
  const out = [], w = document.createTreeWalker(document.querySelector('.app') || document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!n.data.trim() || !e || e.closest('script,style,select,option,[hidden],button:disabled,.fx-nav,.skip-link,del,s')) continue;
    if (!e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const s = getComputedStyle(e); if (s.clipPath !== 'none' || s.clip !== 'auto') continue;
    let op = 1; for (let p = e; p; p = p.parentElement) op *= Number(getComputedStyle(p).opacity);
    const svg = !!e.closest('svg'), col = rgb(svg ? s.fill : s.color), px = parseFloat(s.fontSize) * (svg ? e.getBoundingClientRect().height / (e.getBBox?.().height || 1e9) : 1), r = document.createRange(); r.selectNodeContents(n);
    for (const q of r.getClientRects()) if (q.width > 3 && q.height > 5) { const L = Math.max(0, q.left), R = Math.min(innerWidth, q.right); const [t0, t1] = cut(e); if (R - L > 3 && q.top + q.height / 2 > t0 && q.top + q.height / 2 < t1) out.push([L, q.top + scrollY, R - L, q.height, ...col, op, px, Number(s.fontWeight), n.data.trim().slice(0, 34), e.className?.baseVal ?? e.className]); } }
  return out; }"""
HIDE = "html .app *, html .app *::before, html .app *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; transition: none !important; } html .app svg text { fill: transparent !important; } html .app .ico { visibility: hidden !important; } .tabs, .lv, .toast, .appbar { display: none !important; }"
lin = np.where(np.arange(256) / 255 <= .04045, np.arange(256) / 255 / 12.92, ((np.arange(256) / 255 + .055) / 1.055) ** 2.4)
lum = lambda a: lin[a[..., 0]] * .2126 + lin[a[..., 1]] * .7152 + lin[a[..., 2]] * .0722

# Adres zmienia się od razu, a widok powstaje dopiero w zdarzeniu `hashchange` (na wolnej maszynie sporo później) — warunek dotyczący adresu
# czeka więc także na narysowany widok (docs/PULAPKI.md, D-131). `__href` = adres, dla którego aplikacja dostała już zdarzenie albo sama go wpisała.
TRACK = """(() => { window.__href = location.href; addEventListener('hashchange', () => { window.__href = location.href; }, true);
  for (const k of ['replaceState', 'pushState']) { const f = history[k]; history[k] = function (...a) { const r = f.apply(this, a); window.__href = location.href; return r; }; } })()"""
# LATE=300 — aplikacja dostaje każdą zmianę adresu z opóźnieniem (ms): test, który czyta starą stronę, pada wtedy zawsze, a nie raz na kilka przebiegów w CI
if os.environ.get('LATE'): TRACK = "addEventListener('hashchange', e => { if (e.late) return; e.stopImmediatePropagation(); setTimeout(() => { const n = new HashChangeEvent('hashchange', { oldURL: e.oldURL, newURL: e.newURL }); n.late = 1; dispatchEvent(n); }, %d); }, true);" % int(os.environ['LATE']) + TRACK
# SAVE=400 — każdy zapis do bazy kończy się później (ms): test, który po zapisie czyta stan sprzed zapisu (warunek spełniony już wcześniej, stała pauza), pada zawsze
SAVE = "(() => { const wait = setTimeout, P = IDBTransaction.prototype, d = Object.getOwnPropertyDescriptor(P, 'oncomplete'); Object.defineProperty(P, 'oncomplete', { ...d, set(f) { d.set.call(this, f && this.mode !== 'readonly' ? e => { window.__busy++; wait(() => { f.call(this, e); wait(() => { window.__busy--; }, 0); }, %d); } : f); } }); })()" % int(os.environ.get('SAVE') or 0)
# Zapis do bazy jest asynchroniczny: `idle` czeka na koniec wszystkich transakcji i odświeżenie widoku po nich (zamiast stałej pauzy)
BUSY = "(() => { const wait = setTimeout, P = IDBDatabase.prototype, t = P.transaction; window.__busy = 0; P.transaction = function (...a) { const x = t.apply(this, a), end = () => wait(() => { window.__busy--; }, 0); window.__busy++; for (const k of ['complete', 'abort']) x.addEventListener(k, end); return x; }; })()"
# Identyfikator urządzenia (`randomId(8)`) jest losowy, a „m” to najszerszy z jego znaków: tu zawsze same „m”, żeby to, czy mieści się w polu, nie zależało od losu
DEVICE = "(() => { const g = crypto.getRandomValues.bind(crypto); crypto.getRandomValues = a => a instanceof Uint8Array && a.length === 8 ? a.fill(12) : g(a); })()"
async def idle(pg): await pg.wait_for_function('() => !window.__busy')
async def wait(pg, js, arg=None):
    await pg.wait_for_function(js, arg=arg)
    if 'location.hash' in js: await drawn(pg)
async def drawn(pg): await pg.wait_for_function("() => window.__href === location.href && !!document.querySelector('main')?.childElementCount")
def settle(pg):   # `goto` w obrębie strony wraca od razu po zmianie adresu — tu dopiero po narysowaniu widoku
    goto = pg.goto
    async def go(url, **k): r = await goto(url, **k); await drawn(pg); return r
    pg.goto = go

async def contrast(pg, label, bad, css='.tabs, .lv, .toast, .appbar { display: none !important; } .hz-view :is(.is-panel, .is-side) { max-height: none !important; }'):
    """Najgorszy kontrast (3. percentyl pikseli pod wierszem) każdego tekstu; próg WCAG AA: 4,5:1, duży tekst 3:1."""
    await pg.wait_for_function("document.getAnimations().every(a => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity)", timeout=8000)
    st = await pg.add_style_tag(content=css + ' html { scroll-behavior: auto !important; }')
    # położenia tekstów przed zrzutem i po nim muszą być te same — inaczej zrzut trafił na układ w trakcie zmiany (dane doładowane, wolna maszyna)
    items = await pg.evaluate(TEXTS)
    for _ in range(12):
        tag = await pg.add_style_tag(content=HIDE); shot = await pg.screenshot(full_page=True, animations='disabled'); await tag.evaluate('e => e.remove()')
        before, items = items, await pg.evaluate(TEXTS)
        if [i[:4] for i in before] == [i[:4] for i in items]: break
        await pg.wait_for_timeout(250)
    else: raise RuntimeError(f'{label}: układ nie ustalił się — brak wiarygodnego pomiaru')
    im = np.asarray(Image.open(io.BytesIO(shot)).convert('RGB')); await st.evaluate('e => e.remove()')
    n = 0
    for x, y, w, h, r, g, b, a, op, px, wg, txt, cls in items:
        box = im[max(0, int(y + h * .16)):int(y + h * .86), int(x):int(x + w) + 1]
        if not box.size: continue
        k = a * op; fg = np.clip(np.array([r, g, b]) * k + box * (1 - k), 0, 255).astype(np.uint8); lb, lf = lum(box), lum(fg)
        c = float(np.percentile((np.maximum(lb, lf) + .05) / (np.minimum(lb, lf) + .05), 3)); need = 3 if px >= 24 or (px >= 18.66 and wg >= 700) else 4.5; n += 1
        if c < need - .05: bad.append(f'{label}: {c:.2f} < {need} — „{txt}” [{cls}] {px:.0f}px')
    return n

async def boot(pw, w, theme, clock, look='horyzont', data=True, engine='chromium', motion='reduce'):
    engine = os.environ.get('ENGINE') or engine   # ENGINE=webkit — cały zestaw w silniku Safari (CI)
    b = await getattr(pw, engine).launch(args=['--font-render-hinting=full'] if os.environ.get('HINT') and engine == 'chromium' else [])   # HINT=1 — szerokości liter zaokrąglane do pełnych pikseli, jak na maszynie CI
    mob = w < 700
    ctx = await b.new_context(viewport={'width': w, 'height': 844}, is_mobile=mob, has_touch=mob, color_scheme=theme, timezone_id='Europe/Warsaw', locale='pl-PL', reduced_motion=motion)
    await ctx.add_init_script(BUSY + ';' + DEVICE + (';' + SAVE if os.environ.get('SAVE') else ''))   # przed zegarem testów — liczy się czas rzeczywisty
    await ctx.clock.install(time=clock)
    if look: await ctx.add_init_script(f"if (!sessionStorage.t) {{ sessionStorage.t = 1; localStorage.setItem('p2027.theme', '{theme}'); localStorage.setItem('p2027.look', '{look}'); }}")
    await ctx.add_init_script(TRACK); pg = await ctx.new_page(); settle(pg); errs = []; pg.set_default_timeout(15000)
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    if os.environ.get('SLOW') and engine == 'chromium': await (await ctx.new_cdp_session(pg)).send('Emulation.setCPUThrottlingRate', {'rate': float(os.environ['SLOW'])})   # SLOW=4 — jak obciążona maszyna CI (wykrywa wyścigi w testach)
    await pg.goto(URL + '#/dane'); await pg.wait_for_selector('text=Stan zapisu')
    if data:
        for obj, f in ((fixtures.synthetic_zapasy(dt.date(2027, 1, 9))[0], f'zapasy_hor_{w}_{theme}.json'), (fixtures.synthetic_care_plan(), f'pielegnacja_hor_{w}_{theme}.json')):
            await pg.set_input_files('input[type=file]', str(fixtures.write(obj, f))); await pg.wait_for_selector('dialog[open]')
            await pg.click('dialog >> text=Scal dane'); await pg.wait_for_selector('text=Zaimportowano'); await pg.goto(URL + '#/wiecej'); await pg.wait_for_selector('.more-list, .hz-wg'); await pg.goto(URL + '#/dane'); await pg.wait_for_selector('text=Stan zapisu')
    await idle(pg)
    return b, pg, errs

async def run_kontrast(pw, w, theme):
    b, pg, errs = await boot(pw, w, theme, at(2027, 1, 12, 16, 52)); bad = []; n = 0; wide = []
    for r in ROUTES:
        await pg.goto(URL + '#/' + r); await pg.wait_for_timeout(220)
        if await pg.evaluate('document.documentElement.scrollWidth > innerWidth'): wide.append(r)
        n += await contrast(pg, r, bad)
    # D-132: początek planu CFA — światło „dziś” stoi tuż przy liczbie dni; niebo musi się rysować (odrzucony gradient daje czarne tło i pozornie dobry kontrast)
    for d in ((2026, 12, 25), (2026, 12, 29)):
        await pg.clock.set_system_time(at(*d, 9, 30)); await pg.goto(URL + '#/wiecej'); await pg.reload(); await pg.goto(URL + '#/cfa'); await pg.wait_for_selector('.hz-sc'); await pg.wait_for_timeout(260)
        n += await contrast(pg, f'cfa {d[2]}.{d[1]}', bad)
        ok('radial-gradient' in await pg.evaluate("getComputedStyle(document.querySelector('.hz-sc'), '::before').backgroundImage"), f'{w} px {theme}: CFA {d[2]}.{d[1]} — niebo nagłówka narysowane')
    for t in SKY:
        await pg.clock.set_system_time(at(2027, 1, 12, *map(int, t.split(':')))); await pg.goto(URL + '#/wiecej'); await pg.wait_for_selector('.more-list, .hz-wg'); await pg.goto(URL + '#/dzis'); await pg.wait_for_timeout(260)
        n += await contrast(pg, f'dzis {t}', bad)
    await b.close()
    seen = {}
    for x in bad: seen.setdefault((x.split(':')[0].split('?')[0], x.split('[')[-1]), []).append(x)
    for v in list(seen.values())[:30]: print('   ', v[0], f'(×{len(v)})' if len(v) > 1 else '')
    ok(not bad, f'{w} px {theme}: kontrast {n} wierszy tekstu na tle z pikseli — poniżej progu: {len(bad)}')
    ok(not wide, f'{w} px {theme}: brak przewijania w poziomie ({wide})'); ok(not errs, f'{w} px {theme}: brak błędów w konsoli ({errs[:2]})')

async def run_przelacznik(pw, w, engine='chromium'):
    """D-127: domyślnie „Horyzont”; przełącznik w Ustawieniach działa od razu, zostaje po przeładowaniu, wraca bez śladu; bez zdarzeń w dzienniku."""
    tag = f'przełącznik {w} px {engine}'
    b, pg, errs = await boot(pw, w, 'dark', at(2027, 1, 12, 7, 40), look=None, data=False, engine=engine)
    attr = lambda: pg.evaluate("[document.documentElement.dataset.look || null, document.querySelector('meta[name=theme-color]').content, getComputedStyle(document.body).fontFamily.split(',')[0].replace(/[\x22]/g, ''), document.documentElement.style.getPropertyValue('--hf')]")
    N = "new Promise(r => { const q = indexedDB.open('p2027'); q.onsuccess = () => { const c = q.result.transaction('events').objectStore('events').count(); c.onsuccess = () => { q.result.close(); r(c.result); }; }; })"
    a = await attr(); ok(a[:3] == ['horyzont', '#050508', 'Horyzont Sans'] and 0 < float(a[3]) < .2, f'{tag}: bez wyboru działa „Horyzont” — barwa paska, krój, światło rano po lewej ({a})')
    n0 = await pg.evaluate(N); await pg.goto(URL + '#/ustawienia'); await pg.wait_for_selector('.set-row, .hz-us'); ok(await pg.locator('.set-swatch').count() == 0, f'{tag}: bez wiersza „Akcent” (kolor tylko w danych)')
    pick = lambda name: pg.get_by_role('group', name='Styl').get_by_role('button', name=name).click()
    stary = lambda: pick('Poprzedni'); nowy = lambda: pick('Horyzont'); await stary(); await pg.wait_for_function('!document.documentElement.dataset.look'); a = await attr(); ok(a == [None, '#090a0d', 'Inter', ''], f'{tag}: „Poprzedni” od razu, bez śladu „Horyzontu” ({a})')
    ok(await pg.locator('.set-swatch').count() == 1, f'{tag}: wiersz „Akcent” we wcześniejszym wyglądzie')
    await przeladuj(pg, '.set-row, .hz-us', stary, tag); a = await attr(); ok(a[0] is None, f'{tag}: „Poprzedni” zostaje po przeładowaniu')
    await pg.goto(URL + '#/dzis'); await pg.wait_for_selector('.dz-now-dial, .dz-dayface'); fonts = await pg.evaluate("[...document.fonts].filter(f => f.family.includes('Horyzont') && f.status !== 'unloaded').length"); ok(fonts == 0, f'{tag}: krój „Horyzontu” nie jest pobierany we wcześniejszym wyglądzie')
    await pg.goto(URL + '#/ustawienia'); await pg.wait_for_selector('.set-row, .hz-us'); await nowy(); await pg.wait_for_function("document.documentElement.dataset.look === 'horyzont'"); a = await attr(); ok(a[:3] == ['horyzont', '#050508', 'Horyzont Sans'], f'{tag}: powrót do „Horyzontu” od razu ({a})')
    await przeladuj(pg, '.set-row, .hz-us', nowy, tag); a = await attr(); ok(a[0] == 'horyzont', f'{tag}: wybór zostaje po przeładowaniu')
    head = await pg.evaluate("document.head.querySelector('script').textContent"); ok('data-look' in head and 'p2027.' in head, f'{tag}: wygląd ustawia skrypt w <head>, przed pierwszym rysowaniem')
    # niebo jest naprawdę narysowane: piksel tuż nad linią horyzontu ma barwę, u góry strony jest ciemno (oba silniki)
    await pg.goto(URL + '#/mpw'); await pg.wait_for_selector('.hz-mh .hz-pb'); await pg.wait_for_timeout(500); y = await pg.evaluate("document.querySelector('.hz-mh .hz-pb').getBoundingClientRect().bottom - 1")
    im = np.asarray(Image.open(io.BytesIO(await pg.screenshot(animations='disabled'))).convert('RGB')).astype(int); s = im.shape[1] / w; px = im[int(y * s) - 2, im.shape[1] - 3]
    ok(px[2] > 110 and px[2] > px[1] + 60, f'{tag}: niebo MPW przy horyzoncie jest nasycone ({px.tolist()})')
    # niebo „Dziś”: rano ciepły horyzont, w nocy ciemny; światło przesuwa się z godziną
    await pg.goto(URL + '#/dzis'); await pg.wait_for_selector('.hz-scene .hz-tw'); rano = await pg.evaluate("['--n0', '--n3', '--hf'].map(k => document.documentElement.style.getPropertyValue(k))")
    await pg.clock.set_system_time(at(2027, 1, 12, 22, 0)); await pg.clock.run_for(31000); noc = await pg.evaluate("['--n0', '--n3', '--hf'].map(k => document.documentElement.style.getPropertyValue(k))")
    ok(rano[1] != noc[1] and float(noc[2]) > float(rano[2]) + .5, f'{tag}: niebo i światło idą za godziną bez przeładowania ({rano} → {noc})')
    n1 = await pg.evaluate(N)
    ok(n0 == n1, f'{tag}: przełączenie nie zapisuje zdarzeń ({n0} → {n1})'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

# Elementy wychodzące poza tor i ucięte teksty: „Horyzont” (szerszy krój) nie może mieć ich więcej niż obecny wygląd na tym samym ekranie
FIT = """() => { document.querySelectorAll('main details').forEach(d => d.open = true); const out = [], name = e => (e.className?.baseVal ?? e.className) + ' „' + e.textContent.slice(0, 26) + '”';
  for (const e of document.querySelectorAll('.app :is(button, a, h1, h2, h3, p, td, strong, span, .stat-v, .seg, .chip)')) { if (!e.getClientRects().length || e.closest('.hz-w-r')) continue;
    const s = getComputedStyle(e), r = e.getBoundingClientRect(), p = e.parentElement.getBoundingClientRect(), ps = getComputedStyle(e.parentElement), wide = e.scrollWidth > e.clientWidth + 1;
    if (wide && s.overflowX === 'visible' && s.display !== 'inline' && e.clientWidth) out.push('tekst poza polem: ' + name(e));
    if (wide && s.textOverflow === 'ellipsis' && s.overflowX === 'hidden') out.push('ucięty: ' + name(e));
    if (r.right > p.right + 2 && ps.display.includes('flex') && !/auto|scroll|hidden|clip/.test(ps.overflowX) && s.position !== 'absolute') out.push('poza torem: ' + name(e)); }
  return [...new Set(out)]; }"""
async def run_miesci(pw, w):
    async def scan(look):
        b, pg, _ = await boot(pw, w, 'dark', at(2027, 1, 12, 16, 52), look=look); res = {}
        for r in ROUTES + ['dzis']:
            await pg.goto(URL + '#/' + r); await pg.wait_for_timeout(160); t = await pg.add_style_tag(content='*::before, *::after { content: none !important; }')   # bez nieba i linii światła — liczą się teksty
            res[r] = set(await pg.evaluate(FIT)); await t.evaluate('e => e.remove()')
        await b.close(); return res
    a, h = await asyncio.gather(scan('instrument'), scan('horyzont')); bad = [f'{r}: {x}' for r in h for x in sorted(h[r] - a[r])]
    ok(not bad, f'{w} px: teksty mieszczą się tak jak w obecnym wyglądzie ({bad[:6]})')

async def main():
    want = sys.argv[1:] or ['przelacznik', 'kontrast-390', 'kontrast-1280', 'miesci']
    if bad_arg := set(want) - {'przelacznik', 'webkit', 'miesci', 'kontrast-390', 'kontrast-1280'}: sys.exit(f'Nieznane części: {sorted(bad_arg)}')
    async with async_playwright() as pw:
        jobs = []
        if 'przelacznik' in want: jobs += [run_przelacznik(pw, 390), run_przelacznik(pw, 1280)]
        if 'webkit' in want: jobs += [run_przelacznik(pw, 390, 'webkit'), run_przelacznik(pw, 1280, 'webkit')]
        if 'miesci' in want: jobs += [run_miesci(pw, 375)]
        for w in (390, 1280):
            if f'kontrast-{w}' in want: jobs += [run_kontrast(pw, w, 'dark'), run_kontrast(pw, w, 'light')]
        for i in range(0, len(jobs), 3): await asyncio.gather(*jobs[i:i + 3])
    bad = [m for c, m in results if not c]
    print(f'\nHoryzont: {len(results)} kontroli, błędów: {len(bad)}'); sys.exit(1 if bad else 0)

if __name__ == '__main__': asyncio.run(main())
