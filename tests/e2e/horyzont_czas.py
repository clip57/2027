"""D-130 „Horyzont”, etap 4: Tydzień, Rok, widok na stojak, znaki modułów i ruch (kurtyna, ustawienie „Ruch”).
Uruchomienie: python3 tests/e2e/horyzont_czas.py [tydzien] [rok] [stojak] [ruch]. Wygląd: horyzont_ekrany.py czas. Dane syntetyczne."""
import asyncio, json, os, re, sys
os.environ.setdefault('LOOK', 'horyzont')
from horyzont import URL, ROOT, at, boot, drawn, ok, results
from horyzont_zapasy import go, text, wait
from hz_seed import seed
from pamiec import przeladuj
from playwright.async_api import async_playwright

DAY = '2027-01-12'; D = (2027, 1, 12, 16, 40)
async def fresh(pw, w, day=D, theme='dark', look='horyzont', **k):
    b, pg, errs = await boot(pw, w, theme, at(*day), look=look, data=False, **k); await seed(pg, DAY, '16:40', stock=True); return b, pg, errs
BLOCKS = {k: json.loads((ROOT / f'src/data/{k}.json').read_text())['D']['bloki'] for k in ('mpw', 'cfa')}
week = lambda k, a, z: [b for b in BLOCKS[k] if a <= b['data'] <= z]

async def run_tydzien(pw, w):
    tag = f'Tydzień {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'dzis?v=tydzien', '.hz-tds'); t = await text(pg, 'main')
    m, c = (week(k, '2027-01-11', '2027-01-17') for k in ('mpw', 'cfa')); L = await pg.evaluate("[...document.querySelectorAll('.hz-arc-c')].map(e => e.getAttribute('aria-label'))")
    ok(await pg.locator('.hz-td').count() == 7 and '11–17 stycznia' in t, f'{tag}: siedem dni 11–17 stycznia'); ok(any(f'z {len(m)},' in x and 'MPW' in x for x in L) and any(f'z {len(c)},' in x and 'CFA' in x for x in L) and any(x.startswith('Serie') for x in L), f'{tag}: łuki z liczbą bloków z planu ({L})')
    letters = await pg.evaluate("[...document.querySelectorAll('.hz-td')].map(e => [...e.querySelectorAll('.hz-sil-w i')].map(i => i.textContent).join(''))"); exp = [''.join(x['blok'] for x in sorted((x for x in m + c if x['data'] == f'2027-01-{d}'), key=lambda x: x['godz'])) for d in range(11, 18)]
    ok(letters == exp, f'{tag}: litery bloków na sylwetkach zgodne z planem ({letters})'); x = await pg.evaluate("[...document.querySelectorAll('.hz-td .hz-sil-w')].map(e => { const i = [...e.children].find(q => q.textContent === 'B'), r = i.getBoundingClientRect(); return Math.round(r.left); })"); ok(len(set(x)) == 1, f'{tag}: ta sama godzina w tym samym miejscu każdego dnia ({x})')
    ok(await pg.locator('.hz-td.is-now').count() == 1 and 'wykonane' in await text(pg, '.hz-td.is-now') and 'wykonane' not in await text(pg, '.hz-td >> nth=4'), f'{tag}: wykonanie tylko do dziś')
    await pg.locator('.hz-td >> nth=3 >> a').click(); await wait(pg, "() => document.querySelector('h1')?.textContent.includes('Czwartek')"); ok('d=2027-01-14' in pg.url, f'{tag}: dotknięcie dnia otwiera jego plan'); await go(pg, 'dzis?v=tydzien', '.hz-tds')
    await pg.get_by_role('link', name='Następny tydzień').click(); await wait(pg, "() => document.querySelector('h1')?.textContent.includes('18–24')"); await pg.keyboard.press('ArrowLeft'); ok(True, f'{tag}: następny tydzień')
    await go(pg, 'dzis?v=tydzien&d=2026-11-23', '.hz-tds'); a = await pg.get_by_role('link', name='Poprzedni tydzień').count(); z0 = 'Dzień zero' in await text(pg, '.hz-td >> nth=0'); await go(pg, 'dzis?v=tydzien&d=2027-12-31', '.hz-tds'); ok(a == 0 and z0 and await pg.get_by_role('link', name='Następny tydzień').count() == 0 and (await text(pg, '.hz-tds')).count('poza planem') == 2, f'{tag}: granice planu, Dzień zero i dni po końcu')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_rok(pw, w):
    tag = f'Rok {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'dzis?v=rok', '.hz-yr'); s = pg.locator('.hz-yr'); val = lambda: s.get_attribute('aria-valuetext')
    ok(await s.get_attribute('aria-valuemax') == '57' and 'Ten tydzień' in await text(pg, '.hz-yr-o') and '11–17 stycznia' in await val(), f'{tag}: 58 tygodni, wybrany bieżący ({await val()})')
    m = await pg.evaluate("[...document.querySelectorAll('.hz-yr-m')].map(e => [e.textContent, e.getBoundingClientRect().left])"); ok([x[0] for x in m] == ['MPW 20.03', 'CFA 13.05', 'Obrona 21.06'] and m[0][1] < m[1][1] < m[2][1], f'{tag}: maszty egzaminów i obrony ({m})')
    x = await pg.evaluate("['.hz-yr-c > svg', '.hz-yr-a'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; })"); ok(x[0] == x[1], f'{tag}: oś miesięcy tej samej szerokości co wykres ({x})')
    await s.focus(); await pg.keyboard.press('ArrowRight'); await wait(pg, "() => document.querySelector('.hz-yr-o h2').textContent.includes('18–24')"); await pg.keyboard.press('End'); await wait(pg, "() => document.querySelector('.hz-yr').getAttribute('aria-valuenow') === '57'"); await pg.keyboard.press('Home'); t = await text(pg, '.hz-yr-o'); ok('29' in t and 'Studia' in t and 'nd Studia' in t, f'{tag}: strzałki, Home i End zmieniają tydzień, studia w faktach')
    r = await s.bounding_box(); await pg.mouse.click(r['x'] + r['width'] * (16.5 / 58), r['y'] + r['height'] - 20); t = await text(pg, '.hz-yr-o'); ok('Egzamin MPW' in t, f'{tag}: wybór wskaźnikiem — tydzień egzaminu MPW ({t[:60]})'); await pg.locator('.hz-yr-o .hz-btn').click(); await pg.wait_for_selector('.hz-tds'); ok('15–21 marca' in await text(pg, 'h1'), f'{tag}: „Otwórz tydzień” prowadzi do wybranego tygodnia')
    await go(pg, 'dzis?v=rok', '.hz-yr'); l = await text(pg, '.hz-yr-l'); ok('za 67 dni' in l and 'Obrona pracy dyplomowej' in l and 'Początek Fazy 1' not in l, f'{tag}: „Przed Tobą” bez minionych dat'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_stojak(pw):
    b, pg, errs = await fresh(pw, 390); tag = 'Stojak'; await go(pg, 'stojak', '.hz-sj'); q = next(x for x in BLOCKS['mpw'] if x['data'] == DAY and x['blok'] == 'Q'); t = await text(pg, '.hz-sj')
    ok('16:40' in t and q['temat'] in t and 'do 17:33' in t and 'zostało 53 min' in t and 'potem' in t, f'{tag}: godzina, bieżący blok, koniec i następne zajęcie ({t[:90]})'); ok(await pg.locator('.tabs:visible, .appbar:visible, .side:visible').count() == 0 and await pg.locator('.hz-sj button').count() == 0, f'{tag}: pełny ekran, niczego się nie odhacza'); ok(await pg.locator('.hz-sj-o').is_visible(), f'{tag}: w pionie podpowiedź „Obróć telefon”')
    await pg.set_viewport_size({'width': 844, 'height': 390}); ok(not await pg.locator('.hz-sj-o').is_visible() and await pg.evaluate("(() => { const a = document.querySelector('.hz-sj-t').getBoundingClientRect(), b = document.querySelector('.hz-sj-i').getBoundingClientRect(), c = document.querySelector('.hz-sil-w').getBoundingClientRect(); return b.left >= a.right && a.bottom <= c.top + 2 && b.bottom <= c.top + 2; })()"), f'{tag}: w poziomie zegar obok zajęcia, nad sylwetką dnia')
    await pg.clock.set_system_time(at(2027, 1, 12, 16, 55)); await pg.clock.run_for(31000); await wait(pg, "() => /16:5[56]/.test(document.querySelector('.hz-sj-t').textContent) && /3[78] min/.test(document.querySelector('.hz-sj-t').textContent)"); ok(True, f'{tag}: zegar i pozostały czas idą same')
    await pg.clock.set_system_time(at(2027, 1, 12, 18, 30)); await pg.clock.run_for(31000); await wait(pg, "t => document.querySelector('.hz-sj')?.textContent.includes(t)", 'Seria'); ok('LOWER 1' in await text(pg, '.hz-sj'), f'{tag}: po zmianie punktu dnia pokazuje serię treningu')
    await pg.keyboard.press('Escape'); await pg.wait_for_selector('.hz-line'); ok('dzis' in pg.url, f'{tag}: Escape zamyka widok'); await go(pg, 'mpw?v=fokus', '.hz-fx-g'); await pg.get_by_role('link', name='Widok na stojak').click(); await pg.wait_for_selector('.hz-sj'); await pg.get_by_role('link', name='Zamknij widok na stojak').click(); await wait(pg, "() => location.hash === '#/mpw?v=fokus'"); ok(True, f'{tag}: wejście ze skupienia nauki i powrót do niego')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()
    # Styl „Poprzedni” od startu (nie zapis w localStorage i przeładowanie — przy adresie file:// Chromium potrafi oddać stan sprzed zapisu, docs/PULAPKI.md)
    b, pg, errs = await fresh(pw, 390, look='instrument'); await pg.goto(URL + '#/stojak'); await pg.wait_for_selector('.dz-head'); ok(await pg.locator('.hz-sj').count() == 0, f'{tag}: w stylu „Poprzedni” adres prowadzi do „Dziś”'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

SPY = "new MutationObserver(r => { for (const x of r) for (const n of x.addedNodes) if (n.classList?.contains('hz-curtain')) window.__k = (window.__k || 0) + 1; }).observe(document.documentElement, { childList: true, subtree: true })"
async def run_ruch(pw):
    out = {}
    for name, reduce, calm, hidden in (('pełny', False, False, False), ('system ogranicza', True, False, False), ('spokojny', False, True, False), ('w tle', False, False, True)):
        b, pg, errs = await fresh(pw, 390, motion='reduce' if reduce else 'no-preference')
        ruch = lambda: pg.evaluate("calm => { if (calm) localStorage.setItem('p2027.motion', 'calm'); }", calm); await ruch()
        await pg.goto(URL + '#/dzis'); await przeladuj(pg, '.hz-line', ruch, f'ruch {name}'); await pg.evaluate(SPY)
        if hidden: await pg.evaluate("Object.defineProperty(document, 'hidden', { get: () => true })")
        k = []
        for r in ('dzis?v=tydzien', 'dieta', 'dieta?d=2027-01-14', 'mpw'): await pg.evaluate("r => { location.hash = '#/' + r; }", r); await drawn(pg); await pg.wait_for_timeout(60); k.append(await pg.evaluate('window.__k || 0'))
        await pg.clock.run_for(900); await pg.wait_for_timeout(60); left = await pg.locator('.hz-curtain').count(); run = await pg.evaluate("document.getAnimations().filter(a => a.playState === 'running').length") if calm else 0
        out[name] = k; ok(left == 0 and not errs and run == 0, f'Ruch, {name}: po przejściu brak śladów w DOM ({left}, animacje {run}, {errs[:1]})'); await b.close()
    ok(out['pełny'] == [0, 1, 1, 2], f"Ruch: kurtyna tylko przy zmianie modułu ({out['pełny']})"); ok(all(out[k] == [0, 0, 0, 0] for k in ('system ogranicza', 'spokojny', 'w tle')), f'Ruch: bez kurtyny przy ograniczeniu ruchu, ustawieniu „spokojny” i w tle ({out})')

async def main():
    parts = set(sys.argv[1:]) or {'tydzien', 'rok', 'stojak', 'ruch'}
    async with async_playwright() as pw:
        jobs = []
        if 'tydzien' in parts: jobs += [run_tydzien(pw, 390), run_tydzien(pw, 1280)]
        if 'rok' in parts: jobs += [run_rok(pw, 390), run_rok(pw, 1280)]
        if 'stojak' in parts: jobs += [run_stojak(pw)]
        if 'ruch' in parts: jobs += [run_ruch(pw)]
        await asyncio.gather(*jobs)
    bad = [x for x in results if not x[0]] if results and isinstance(results[0], tuple) else []
    print(f'\nHoryzont, czas: {len(results)} kontroli, błędów: {len(bad)}'); sys.exit(1 if bad else 0)
asyncio.run(main())
