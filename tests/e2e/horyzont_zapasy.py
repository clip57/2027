"""D-129 „Horyzont”, etap 3: Zapasy i lista zakupów. Zapisy porównane ze stylem „Poprzedni”, liczby z obliczeniami, odhaczenia, „Cofnij”, paragon, historia, własna pozycja, szukanie i filtry w adresie.
Uruchomienie: python3 tests/e2e/horyzont_zapasy.py [zapisy] [stany] [zakupy] [brzegi]. Wygląd: horyzont_ekrany.py zapasy. Dane syntetyczne."""
import asyncio, os, re, sys
os.environ.setdefault('LOOK', 'horyzont')
from horyzont import URL, at, boot, ok, results
from horyzont_dzis import EV
from hz_seed import data, seed
from playwright.async_api import async_playwright

DAY = '2027-01-12'; D = (2027, 1, 12, 18, 40); ITEMS = data('catalog')['items']; INV = ('inv.count', 'inv.move', 'inv.dayshift')
clean = lambda t: re.sub(r'\s+', ' ', t.replace('\xa0', ' ')).strip()
async def text(pg, sel): return clean(await pg.locator(sel).first.inner_text())
async def go(pg, route, sel='.hz-scene'): await pg.goto(URL + '#/' + route); await pg.wait_for_selector(sel)
async def evs(pg, *types): return [e for t in types for e in await pg.evaluate(EV, t)]
wait = lambda pg, js, arg=None: pg.wait_for_function(js, arg=arg)
async def fresh(pw, w, look='horyzont', stock=True, day=D):
    b, pg, errs = await boot(pw, w, 'dark', at(*day), look=look, data=False)
    if stock: await seed(pg, DAY, '18:40', study=False, train=False, stock=True)
    return b, pg, errs

# Ta sama kolejność czynności w obu stylach: stan, opakowanie, porcje, dzień, puste pole, zakupy w koszyku i do stanów, cofnięcie
async def sequence(pw, look):
    hz = look == 'horyzont'; b, pg, errs = await fresh(pw, 390, look); n0 = {t: len(await evs(pg, t)) for t in INV + ('setting',)}
    box = '.hz-zp' if hz else '.inv-item'; await go(pg, 'zapasy?q=Banan', box); x = pg.locator(box, has_text='Banan').first; pause = lambda: pg.wait_for_timeout(220)
    async def put(v): i = x.get_by_label('Stan: Banan') if hz else x.locator('input').first; await i.fill(v); await i.dispatch_event('change'); await pause()
    async def press(name):
        d = x.locator('.hz-exp, details').first
        if hz and await d.get_attribute('aria-expanded') == 'false': await d.click()
        await x.get_by_role('button', name=re.compile(name)).first.click(); await pause()
    await put('240'); await put(''); await (put('abc') if hz else put('')); await press('^Dodaj opakowanie' if hz else r'^(\+|Dodaj opakowanie)')
    if hz: await pg.locator('#zap-wiecej summary').click(); await pg.get_by_role('button', name='Odlicz zużycie dnia').click()
    else: await pg.locator('.daycard summary').first.click(); await pg.get_by_role('button', name='−1 dzień (odlicz)').click()
    await pause(); out = [(e.get('prod'), e.get('qty'), e.get('date'), e.get('kind'), e.get('dir')) for t in INV for e in (await evs(pg, t))[n0[t]:]]; await b.close(); return out, errs
async def run_zapisy(pw):
    (a, e1), (h, e2) = await asyncio.gather(sequence(pw, 'instrument'), sequence(pw, 'horyzont')); ok(a == h and len(set(h)) == 3, f'zapisy: te same zdarzenia w obu stylach, puste i błędne pole bez zapisu ({a} | {h})'); ok(not e1 + e2, f'zapisy: brak błędów w konsoli ({(e1 + e2)[:2]})')

async def run_stany(pw, w):
    tag = f'Zapasy {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'zapasy', '.hz-zp'); hero = await text(pg, '.hz-mh'); need = int(re.search(r'(\d+) ?do kupienia', hero)[1]); tab = lambda n: pg.locator('.hz-zpf-t a', has_text=n)
    num = lambda n: pg.evaluate("n => { const d = [...document.querySelectorAll('.hz-mh-f dt')].find(e => e.textContent === n); return +d.nextElementSibling.textContent; }", n)
    ok('Zakupy czw 14.01' in hero and '15:30–16:00' in hero and 'za 2 dni' in hero, f'{tag}: najbliższe zakupy z planu ({hero[:90]})')
    ok(await text(pg, '.hz-zpf-t a >> nth=0') == f'Wszystkie {len(ITEMS)}' and await text(pg, '.hz-zpf-t a >> nth=1') == f'Do kupienia {need}' and need > 5, f'{tag}: liczniki — {len(ITEMS)} pozycji, {need} do kupienia')
    low = await num('Braki przed zakupami'); await pg.get_by_role('button', name=re.compile('^Pokaż pozostałe')).click(); ok(await pg.locator('.hz-zp').count() == len(ITEMS), f'{tag}: „Pokaż pozostałe” — komplet pozycji')
    ok(await pg.locator('.hz-zp-w > p', has_text=re.compile('zabraknie przed zakupami|^brak')).count() == low, f'{tag}: braki przed zakupami w nagłówku i na liście ({low})')
    # Suwak: strzałki przesuwają dzień, odczyt słowny
    s = pg.locator('.hz-pb').first; await s.focus(); await pg.keyboard.press('ArrowRight'); t = await s.get_attribute('aria-valuetext'); ok(clean(t).startswith('śr 13.01'), f'{tag}: suwak wykresu z klawiatury ({t})'); await s.blur()
    # Filtry i szukanie w adresie; punktowe odświeżenie po zapisie
    await tab('Do kupienia').click(); await wait(pg, "() => location.hash.includes('s=shop')"); await wait(pg, 'n => document.querySelectorAll(".hz-zp").length > 0 && document.querySelectorAll(".hz-zp").length <= n', need); ok(await pg.locator('.hz-zp').count() >= min(18, need), f'{tag}: filtr „Do kupienia”')
    await tab('Wszystkie').click(); await wait(pg, "() => !location.hash.includes('s=')"); f = pg.get_by_label('Szukaj pozycji'); await f.fill('ban'); await wait(pg, "() => location.hash.includes('q=ban') && document.querySelectorAll('.hz-zp').length < 4"); ok('Banan' in await text(pg, '.hz-zps') and await f.evaluate('e => e === document.activeElement'), f'{tag}: szukanie na bieżąco, pole zachowuje fokus')
    await pg.evaluate("document.querySelector('.hz-zpf').dataset.t = '1'"); x = pg.locator('.hz-zp', has_text='Banan').first; i = x.get_by_label('Stan: Banan'); await i.fill('5000'); await i.press('Tab'); await wait(pg, "() => document.querySelector('.hz-zp').innerText.includes('W normie')")   # skutek zapisu, nie wpisana wartość (w WebKit zapis trwa dłużej)
    ok(await pg.locator('.hz-zpf[data-t]').count() == 1 and 'W normie' in await text(pg, '.hz-zp') and 'Kup' not in await text(pg, '.hz-zp-w'), f'{tag}: po zapisie odświeżona jedna pozycja, reszta strony bez przebudowy')
    ok(int(re.search(r'(\d+) ?do kupienia', await text(pg, '.hz-mh'))[1]) == need - 1, f'{tag}: liczba do kupienia maleje o jeden')
    # Szczegóły: wykres, porcje, cofnięcie z komunikatu
    x = pg.locator('.hz-zp', has_text='Banan').first; await x.get_by_role('button', name='Szczegóły: Banan').click(); d = await text(pg, '.hz-zp-d'); ok(all(k in d for k in ('Zużycie', 'następne 14 dni', 'Opakowanie', 'Kategoria')) and await x.locator('.hz-sl').count() == 28, f'{tag}: szczegóły ze stanem w czasie i zużyciem')
    n = len(await evs(pg, 'inv.move')); await x.get_by_role('button', name='Odejmij porcję: Banan').click(); await wait(pg, "() => document.querySelector('.hz-zp input').value.replace(/\\s/g, '') !== '5000'"); e = (await evs(pg, 'inv.move'))[n:]; ok(len(e) == 1 and e[0]['kind'] == 'adjust' and e[0]['qty'] < 0 and await pg.locator('.hz-zp-d').count() == 1, f'{tag}: minus porcja, szczegóły zostają otwarte')
    await pg.locator('#toast, .toast').get_by_role('button', name=re.compile('Cofnij')).click(); await wait(pg, "() => document.querySelector('.hz-zp input').value.replace(/\\s/g, '') === '5000'"); ok(True, f'{tag}: „Cofnij” z komunikatu przywraca stan')
    # Więcej działań: komplet narzędzi, paragon, historia, własna pozycja
    m = pg.locator('#zap-wiecej'); await m.evaluate('e => { e.open = true; }'); names = await m.locator('button').evaluate_all('l => l.map(e => e.textContent)'); ok(all(k in names for k in ('Dodaj pozycję', 'Paragon', 'Cofnij', 'Historia', 'Raport do schowka', 'Kopia', 'Cofnij zużycie dnia', 'Odlicz zużycie dnia', 'Zeruj stany', 'Fabryczna lista')), f'{tag}: komplet działań ({len(names)})')
    q0 = await text(pg, '#zap-wiecej .hz-mute'); await pg.locator('.hz-zp', has_text='Banan').first.get_by_role('button', name='Odejmij porcję: Banan').click(); await wait(pg, 'q => document.querySelector("#zap-wiecej .hz-mute").textContent.replace(/\\s+/g, " ").trim() !== q', q0); ok(await m.evaluate('e => e.open'), f'{tag}: „Więcej działań” zostaje otwarte po zapisie'); await pg.locator('#toast, .toast').get_by_role('button', name=re.compile('Cofnij')).click(); await wait(pg, "() => document.querySelector('.hz-zp input').value.replace(/\\s/g, '') === '5000'")
    await m.get_by_role('button', name='Paragon').click(); await pg.locator('dialog textarea').fill('banan 1,2 kg\nczekolada gorzka 100 g'); await pg.get_by_role('button', name='Sprawdź').click(); await pg.wait_for_selector('.rc-preview li, .rc-preview p'); await pg.get_by_role('button', name='Dodaj do zapasów').click(); await wait(pg, "() => !document.querySelector('dialog') && document.querySelector('.hz-zp input').value.replace(/\\s/g, '') === '6200'"); ok(True, f'{tag}: paragon z podglądem dopisuje zakup')
    await pg.locator('#zap-wiecej').evaluate('e => { e.open = true; }'); await pg.locator('#zap-wiecej').get_by_role('button', name='Historia').click(); await pg.wait_for_selector('dialog[open]'); ok('Banan' in await text(pg, 'dialog'), f'{tag}: historia zmian'); await pg.keyboard.press('Escape'); await wait(pg, "() => !document.querySelector('dialog[open]')")
    await go(pg, 'zapasy?a=dodaj', 'dialog[open]'); ok('a=dodaj' not in pg.url, f'{tag}: adres „Dodaj pozycję” otwiera okno i znika z adresu'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_zakupy(pw, w):
    tag = f'Zakupy {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'zapasy', '.hz-zp'); need = int(re.search(r'(\d+) ?do kupienia', await text(pg, '.hz-mh'))[1]); await pg.get_by_role('link', name='Lista zakupów').click(); await pg.wait_for_selector('.hz-zk li')
    li = pg.locator('.hz-zk li'); basket = lambda k: wait(pg, "k => document.querySelector('.hz-mh-v').innerText.replace(/\\s+/g, ' ').trim().startsWith(String(k))", k)
    ok('a=zakupy' in pg.url and await li.count() == need and f'z {need} w koszyku' in await text(pg, '.hz-mh') and await pg.locator('.hz-zl > i').count() == need, f'{tag}: {need} pozycji, tyle samo wież')
    for k in (0, 1, 2): await li.nth(k).locator('.ck').click(); await basket(k + 1)
    ok(await pg.locator('.hz-zl .is-on').count() == 3 and await pg.locator('.hz-dock').count() == 1 and await pg.get_by_role('button', name='Dodaj wszystko do stanów').count() == 0, f'{tag}: trzy w koszyku — wieże świecą, przycisk „Kupione” przyklejony')
    q = li.nth(0).locator('input'); await q.fill('777'); await q.dispatch_event('change'); q2 = li.nth(1).locator('input'); v2 = await q2.input_value(); await q2.fill('x'); await q2.dispatch_event('change'); ok(await q2.input_value() == v2, f'{tag}: błędna ilość odrzucona')
    await pg.reload(); await pg.wait_for_selector('.hz-zk li'); ok(await pg.locator('.hz-zk li.is-done').count() == 3, f'{tag}: koszyk po przeładowaniu'); q = pg.locator('.hz-zk li').nth(0).locator('input'); await q.fill('777'); await q.dispatch_event('change')
    href = await pg.get_by_role('link', name='Do Przypomnień').get_attribute('href'); ok(href.startswith('shortcuts://run-shortcut?name=DodajZakupySpozywcze&input=text&text=') and href.count('%0A') == 2, f'{tag}: do Przypomnień — trzy pozycje z koszyka')
    n = len(await evs(pg, 'inv.move')); await pg.get_by_role('button', name=re.compile(r'^Kupione, dodaj do stanów \(3\)')).click(); await wait(pg, "k => document.querySelectorAll('.hz-zk li').length <= k", need - 1); e = (await evs(pg, 'inv.move'))[n:]
    ok(len(e) == 3 and e[0]['qty'] == 777 and all(x['kind'] == 'purchase' and x['date'] == DAY for x in e) and await pg.locator('.hz-zk li.is-done').count() == 0, f'{tag}: „Kupione” zapisuje trzy zakupy, w tym zmienioną ilość')
    await pg.locator('#toast, .toast').get_by_role('button', name=re.compile('Cofnij')).click(); await wait(pg, "k => document.querySelectorAll('.hz-zk li').length === k", need); ok(True, f'{tag}: „Cofnij” przywraca całą operację')
    await pg.get_by_role('link', name='Zamknij listę').click(); await pg.wait_for_selector('.hz-zp'); ok('a=zakupy' not in pg.url, f'{tag}: zamknięcie wraca do stanów'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_brzegi(pw):
    b, pg, errs = await fresh(pw, 390, stock=False); await go(pg, 'zapasy', '.hz-zp'); h = await text(pg, '.hz-mh'); ok('Ustaw stany pozycji' in h and '0 do kupienia' in h and await pg.locator('.hz-pb').count() == 0, f'bez stanów: zachęta zamiast wykresu ({h[:80]})')
    await go(pg, 'zapasy?a=zakupy', '.is-zakupy'); ok('Ustaw stany' in await text(pg, '.hz-mh'), 'bez stanów: pusta lista zakupów z wyjaśnieniem'); ok(not errs, f'bez stanów: brak błędów w konsoli ({errs[:2]})'); await b.close()
    b, pg, errs = await fresh(pw, 390, day=(2028, 1, 3, 9, 0)); await go(pg, 'zapasy', '.hz-zp'); h = await text(pg, '.hz-mh'); ok('Bez zakupów w planie' in h and 'plan zakończył się' in h, f'po końcu planu: bez daty zakupów ({h[:90]})'); ok(not errs, f'po końcu planu: brak błędów w konsoli ({errs[:2]})'); await b.close()
    # Koniec okna zakupów w czwartek: o 16:00 najbliższe stają się następne
    b, pg, errs = await fresh(pw, 390, day=(2027, 1, 14, 15, 58)); await go(pg, 'zapasy', '.hz-zp'); ok('Zakupy czw 14.01' in await text(pg, '.hz-mh') and 'dziś' in await text(pg, '.hz-mh'), 'dzień zakupów: „dziś” do końca okna'); await pg.clock.run_for(180000); await wait(pg, "() => document.querySelector('.hz-mh').textContent.includes('21.01')"); ok(True, 'po końcu okna: następne zakupy bez przeładowania'); await b.close()

PARTS = {'zapisy': lambda pw: [run_zapisy(pw)], 'stany': lambda pw: [run_stany(pw, w) for w in (390, 1280)], 'zakupy': lambda pw: [run_zakupy(pw, w) for w in (390, 1280)], 'brzegi': lambda pw: [run_brzegi(pw)]}
async def main():
    async with async_playwright() as pw:
        jobs = [j for p in (sys.argv[1:] or PARTS) for j in PARTS[p](pw)]
        for i in range(0, len(jobs), 3): await asyncio.gather(*jobs[i:i + 3])
    bad = [m for c, m in results if not c]; print(f'\nHoryzont, zapasy: {len(results)} kontroli, błędów: {len(bad)}'); sys.exit(1 if bad else 0)
if __name__ == '__main__': asyncio.run(main())
