"""D-134: Poranek (waga, ciśnienie, sen, obwody), Pomiary, Sprawy i zegary planu, podpowiedź po krótkiej nocy, polecenia wyszukiwarki, kalendarz i Skróty.
Uruchomienie: python3 tests/e2e/poranek.py — oba style × 390 i 1280 px, z axe. Wyłącznie wartości umowne (80 kg, 120/80), bez danych użytkownika."""
import asyncio, datetime as dt, functools, http.server, os, sys, threading
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from horyzont import ROOT, URL, at, boot, ok, results
from playwright.async_api import async_playwright

D0 = dt.date(2027, 1, 12); AXE = (ROOT / 'node_modules/axe-core/axe.min.js').read_text()
SEED = """async evs => { const q = indexedDB.open('p2027'); await new Promise(r => q.onsuccess = r); const t = q.result.transaction('events', 'readwrite'); evs.forEach(e => t.objectStore('events').put(e)); await new Promise(r => t.oncomplete = r); q.result.close(); }"""
GET = "k => new Promise(r => { const q = indexedDB.open('p2027'); q.onsuccess = () => { const a = q.result.transaction('events').objectStore('events').getAll(); a.onsuccess = () => { q.result.close(); r(a.result.filter(e => e.d.key === k).sort((x, y) => x.hlc < y.hlc ? -1 : 1).map(e => e.d.value)); }; }; })"

def events():
    out = []
    def put(k, v): n = len(out); out.append({'id': f'seed-{n:06d}', 'hlc': f'{1790000000000 + n:013d}:0000:seeddevice', 'dev': 'seeddevice', 't': 'setting', 'v': 1, 'at': '2027-01-11T10:00:00.000Z', 'd': {'key': k, 'value': v}})
    for i in range(1, 30):   # stałe tempo −0,4% tygodniowo; co szósta noc poza oknem
        d = (D0 - dt.timedelta(i)).isoformat(); put(f'body.kg:{d}', round(80 * (1 + .004 * i / 7), 2)); put(f'body.sys:{d}', 120); put(f'body.dia:{d}', 80); put(f'body.bed:{d}', '00:10' if i % 6 == 0 else '23:00'); put(f'body.up:{d}', '07:00')
    put('body.talia:2027-01-11', 90); put('body.biodra:2027-01-11', 100); put('body.height', 180)
    return out

async def text(pg, sel): return ' '.join((await pg.locator(sel).inner_text()).replace('\xa0', ' ').split())
async def go(pg, r, sel): await pg.evaluate("r => { location.hash = '#/' + r; }", r); await pg.wait_for_selector(sel)
async def axe(pg, tag, name):
    await pg.evaluate(AXE); bad = await pg.evaluate("async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map(v => v.id + ': ' + v.nodes[0].target)")
    wide = await pg.evaluate('document.documentElement.scrollWidth - innerWidth'); ok(not bad and wide <= 0, f'{tag} {name}: axe i szerokość ({bad[:3]}, {wide})')
async def toast(pg, t): await pg.wait_for_function("t => document.querySelector('#toast')?.textContent.replace(/\\u00a0/g, ' ').includes(t)", arg=t)

async def run(pw, look, w, theme):
    tag = f'{look} {w} px {theme}'; b, pg, errs = await boot(pw, w, theme, at(2027, 1, 12, 7, 5), look=look, data=False); hz = look == 'horyzont'
    await go(pg, 'dzis', '.mat-call'); ok('także obwody' in await text(pg, '.mat-call'), f'{tag}: rano pasek „Poranek”, pierwszy raz także obwody')
    await pg.evaluate(SEED, events()); await pg.reload(); await pg.wait_for_selector('.mat-call'); ok('obwody' not in await text(pg, '.mat-call') and 'talia' not in await text(pg, '.mat-call'), f'{tag}: obwody z wczoraj nie wracają dziś')
    # Wpis: kontrola wartości, przecinek, krótka noc, „Cofnij”
    await pg.locator('.mat-call button').click(); dlg = pg.locator('dialog[open]'); f = lambda n: dlg.get_by_label(n, exact=False)
    ok(await f('Zaśnięcie').input_value() == '23:00' and await f('Pobudka').input_value() == '07:00', f'{tag}: godziny snu z planu'); await axe(pg, tag, 'okno Poranka')
    await f('Ciśnienie skurczowe').fill('120'); await dlg.get_by_role('button', name='Zapisz').click(); ok('podaj obie wartości' in await text(pg, 'dialog .sheet-msg'), f'{tag}: połowa ciśnienia zatrzymuje zapis')
    await f('Waga, kg').fill('79,9'); await f('Ciśnienie rozkurczowe').fill('80'); await f('Zaśnięcie').fill('01:00'); await dlg.get_by_role('button', name='Zapisz').click(); await toast(pg, 'Zapisano poranek')
    ok(await pg.evaluate(GET, 'body.kg:2027-01-12') == [79.9] and await pg.evaluate(GET, 'body.talia:2027-01-12') == [], f'{tag}: zapisane tylko wpisane pola'); ok(await pg.locator('.mat-call').count() == 0, f'{tag}: pasek znika po wpisie')
    m = await text(pg, 'main'); ok('79,9 kg' in m and '120 / 80' in m and '−0,4% tygodniowo, w zakresie z planu' in m and 'zdjąć po jednej serii' in m, f'{tag}: karta z wpisem, tempem i podpowiedzią po krótkiej nocy'); await axe(pg, tag, '„Dziś”')
    await go(pg, 'trening', '.mat-hint'); ok('Sen 6 h 00 min' in await text(pg, '.mat-hint'), f'{tag}: podpowiedź w Treningu')
    await go(pg, 'dzis?v=pomiary', '.mat-l'); m = await text(pg, 'main'); ok('5 z 7' in m and '0,50' in m and await pg.locator('.mat-l li').count() == 30, f'{tag}: Pomiary — noce w oknie, talia do wzrostu, 30 wpisów'); await axe(pg, tag, 'Pomiary')
    if hz: await pg.locator('.hz-pb').focus(); await pg.keyboard.press('ArrowLeft'); ok('11.01' in await text(pg, '.hz-pb-t'), f'{tag}: odczyt wykresu strzałkami')
    await pg.locator('.mat-l .mat-e').nth(0).click(); await f('Waga, kg').fill(''); await dlg.get_by_role('button', name='Zapisz').click(); await toast(pg, 'Zapisano poranek'); await pg.get_by_role('button', name='Cofnij zapis poranka').click()
    await pg.wait_for_function("() => document.querySelector('.mat-l li').textContent.includes('79,9')"); ok(await pg.evaluate(GET, 'body.kg:2027-01-12') == [79.9, None, 79.9], f'{tag}: puste pole usuwa wagę, „Cofnij” przywraca')
    # Sprawy: polecenie z wyszukiwarki, kolizja z planem, odhaczenie, edycja, usunięcie, zegar
    await go(pg, 'dieta', 'h1'); await pg.keyboard.press('Control+k'); await pg.locator('.gs-input').fill('Wizyta umowna'); await pg.locator('.gs-hit-cmd', has_text='Dodaj sprawę').click(); await pg.wait_for_selector('dialog[open] input[type=time]')
    ok(await f('Co').first.input_value() == 'Wizyta umowna', f'{tag}: treść z wyszukiwarki w oknie nowej sprawy'); await f('Godzina').fill('16:45'); await pg.wait_for_selector('dialog .mat-hint:not([hidden])'); ok('blok Q' in await text(pg, 'dialog .mat-hint'), f'{tag}: kolizja z blokiem nauki'); await axe(pg, tag, 'okno sprawy')
    await dlg.get_by_role('button', name='Dodaj sprawę').click(); await toast(pg, 'Dodano sprawę'); ok('a=' not in pg.url and await pg.locator('.is-todo', has_text='Wizyta umowna').count() == 1, f'{tag}: sprawa w karcie „Dziś”')
    if hz: ok(await pg.locator('.hz-row h3', has_text='Wizyta umowna').count() == 1, f'{tag}: sprawa z godziną w planie dnia'); await go(pg, 'dzis?v=rok', '.hz-yr-l'); l = await text(pg, '.hz-yr-l'); ok('Wizyta umowna' in l and 'zgłoszenie i opłata' in l, f'{tag}: sprawy i terminy w „Roku”')
    await go(pg, 'dzis?v=sprawy', '.is-todo'); await axe(pg, tag, 'Sprawy'); m = await text(pg, 'main'); ok(all(x in m for x in ('Po terminie', 'Teraz', 'Później', 'rejestracja na maj', 'Pomiar BIA')), f'{tag}: zegary planu w grupach')
    await pg.get_by_role('button', name='Wizyta umowna: do zrobienia').click(); await toast(pg, 'zrobione'); await pg.wait_for_selector('details.mat-more'); ok('Zrobione, 1' in await text(pg, 'details.mat-more summary'), f'{tag}: odhaczona sprawa w „Zrobione”'); await pg.get_by_role('button', name='Cofnij: Wizyta umowna').click()
    await pg.get_by_role('button', name='Edytuj: Wizyta umowna').click(); await dlg.get_by_role('button', name='Usuń').click(); await toast(pg, 'Usunięto'); ok('Wizyta umowna' not in await text(pg, 'main'), f'{tag}: usunięcie')
    await pg.get_by_role('button', name='Pomiar BIA: do zrobienia').click(); await toast(pg, 'Pomiar BIA'); ok(await pg.evaluate(GET, 'zegar:bia') == ['2027-01-12'] and 'od wt 23.02' in await text(pg, 'main'), f'{tag}: BIA liczy następny termin od dziś')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_web(pw):   # adres dla Skrótów istnieje tylko w wersji z serwera; otwarcie go pokazuje okno wpisu
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT / 'dist/web'))); threading.Thread(target=srv.serve_forever, daemon=True).start(); base = f'http://127.0.0.1:{srv.server_port}/'
    b = await pw.chromium.launch(); c = await b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Europe/Warsaw'); pg = await c.new_page(); await pg.clock.install(time=at(2027, 1, 12, 7, 0))
    await pg.goto(base + '#/dzis?a=poranek'); await pg.wait_for_selector('dialog[open]'); ok('Poranek, wt 12.01' in await text(pg, 'dialog[open]') and pg.url.endswith('#/dzis'), 'Skrót: adres otwiera okno Poranka'); await pg.keyboard.press('Escape')
    await go(pg, 'dane', '.dn-skrot'); await pg.locator('.dn-skrot summary').click()
    await pg.wait_for_function("() => document.querySelector('.dn-skrot')?.innerText.includes('#/dzis?a=poranek')")   # odświeżenie w tle zamyka szczegóły na chwilę i je przywraca
    ok(base + '#/dzis?a=poranek' in await pg.evaluate("document.querySelector('.dn-skrot').textContent"), 'Dane: instrukcja Skrótu z adresem'); await axe(pg, 'Dane', 'instrukcja Skrótu'); await b.close(); srv.shutdown()

async def main():
    async with async_playwright() as pw: await asyncio.gather(*[run(pw, *x) for x in (('horyzont', 390, 'dark'), ('horyzont', 1280, 'light'), ('instrument', 390, 'light'), ('instrument', 1280, 'dark'))], run_web(pw))
    bad = [m for c, m in results if not c]; print(f'\nPoranek i Sprawy: {len(results)} kontroli, błędów: {len(bad)}'); sys.exit(1 if bad else 0)
if __name__ == '__main__': asyncio.run(main())
