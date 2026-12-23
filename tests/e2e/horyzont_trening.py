"""D-129 „Horyzont”, etap 3: Trening — sesja, statystyki, historia i skupienie. Zapisy porównane ze stylem „Poprzedni”, liczby z danymi syntetycznymi i planem, przerwa, stoper, klawiatura, gesty.
Uruchomienie: python3 tests/e2e/horyzont_trening.py [sesja] [skupienie] [liczby] albo `webkit`. Wygląd (rozmiary, język, kontrast): horyzont_ekrany.py trening. Dane syntetyczne."""
import asyncio, os, re, sys
os.environ.setdefault('LOOK', 'horyzont')
from horyzont import URL, at, boot, ok, results
from horyzont_dzis import EV, text
from hz_seed import data, events, phase, seed, WD
from playwright.async_api import async_playwright

DAY = '2027-01-12'; D = (2027, 1, 12, 18, 40); T = data('training')['days']; PLAN = [(e, e['series'][phase(DAY)]) for e in T['wt']]; TOTAL = sum(n for _, n in PLAN)
async def go(pg, route, sel): await pg.goto(URL + '#/' + route); await pg.wait_for_selector(sel)
wait = lambda pg, js, arg=None: pg.wait_for_function(js, arg=arg)
sets = lambda pg: pg.evaluate(EV, 'train.set')
clean = lambda t: re.sub(r'\s+', ' ', t.replace('\xa0', ' ')).strip()

# Ta sama kolejność czynności w obu stylach: kg, powt., RIR, odhaczenie, cofnięcie, seria opcjonalna, minuty sesji
async def sequence(pw, look):
    hz = look == 'horyzont'; b, pg, errs = await boot(pw, 390, 'dark', at(*D), look=look, data=False); e, n = PLAN[0]; name = e['name']
    await go(pg, 'trening', '.hz-se' if hz else '.hero-tr'); box = pg.locator('.hz-ex').first if hz else pg.locator('main')
    async def put(q, f, v):
        x = box.get_by_label(re.compile(f'^{re.escape(name)}.* seria {q}: ({f})', re.I)).first; await x.fill(v); await x.dispatch_event('change'); await pg.wait_for_timeout(180)
    for q, f, v in ((1, 'kg|ciężar', '72,5' if hz else '72.5'), (1, 'powt', '11'), (1, 'RIR', '2')): await put(q, f, v)
    tile = box.locator('.hz-se .ck' if hz else '.set-toggle')
    await tile.nth(0).click(); await pg.wait_for_timeout(200); await tile.nth(0).click(); await pg.wait_for_timeout(200)
    out = await sets(pg); await b.close(); return out, errs

async def run_sesja(pw, w, engine='chromium'):
    tag = f'Trening, sesja {w} px {engine}'; b, pg, errs = await boot(pw, w, 'dark', at(*D), data=False, engine=engine); await seed(pg, DAY, '18:40', study=False); n0 = len(await sets(pg))
    await go(pg, 'trening', '.hz-se'); hero = clean(await text(pg, '.hz-mh')); ok(re.search(rf'5 ?z {TOTAL} serii', hero) and 'LOWER 1' in hero and PLAN[1][0]['name'] in hero and 'Seria 3 z 3' in hero, f'{tag}: nagłówek — 5 z {TOTAL} serii i następna seria ({hero[:120]})')
    ok(await pg.locator('.hz-wt-d').count() == 7 and await pg.locator('.hz-wt-d[aria-current] .hz-wt-s i.is-on').count() == 5 and await pg.locator('.hz-wt-d').first.locator('i.is-on').count() == sum(e['series'][phase('2027-01-11')] for e in T['pon']), f'{tag}: tydzień — wykonane serie zapalone')
    ok(await pg.locator('.hz-ex').count() == len(PLAN) and await pg.locator('.hz-ex.is-done').count() == 1 and await pg.locator('.hz-ex.is-now').count() == 1, f'{tag}: {len(PLAN)} ćwiczeń, jedno wykonane, jedno bieżące')
    # Podpowiedź: szara wartość zapisuje się dopiero przy odhaczeniu; przerwa rusza; „Cofnij” z komunikatu
    await pg.locator('.hz-mh').get_by_role('button', name='Seria wykonana').click(); await wait(pg, "() => /6\\s*z/.test(document.querySelector('.hz-mh').textContent)"); e = (await sets(pg))[n0:]
    ok(len(e) == 1 and e[0]['ex'] == PLAN[1][0]['id'] and e[0]['set'] == 3 and e[0]['done'] and e[0]['kg'] == 32.5 and e[0]['reps'] == 12, f'{tag}: „Seria wykonana” zapisuje serię z widoczną podpowiedzią ({e})')
    ok(await pg.locator('main .tr-rest').count() == 1 and PLAN[2][0]['name'] in clean(await text(pg, '.hz-mh')), f'{tag}: przerwa i następne ćwiczenie w nagłówku')
    await pg.clock.run_for(1000); t1 = await pg.locator('main .tr-rest').text_content(); await pg.clock.run_for(5000); ok(t1 != await pg.locator('main .tr-rest').text_content(), f'{tag}: odliczanie przerwy')
    # Wpis w polu i odhaczenie kaflem na karcie ćwiczenia
    x = pg.locator('.hz-ex').nth(2); i = x.locator('.hz-se').first.locator('input'); await i.nth(0).fill('41,5'); await i.nth(0).dispatch_event('change'); await pg.wait_for_timeout(200); e = await sets(pg)
    ok(e[-1]['kg'] == 41.5 and e[-1]['done'] is False and e[-1].get('reps') is None, f'{tag}: sam ciężar nie oznacza serii i nie dopisuje podpowiedzi ({e[-1]})')
    k = len(e); await i.nth(0).fill('abc'); await i.nth(0).dispatch_event('change'); await pg.wait_for_timeout(200); ok(len(await sets(pg)) == k and await i.nth(0).input_value() == '41,5', f'{tag}: błędna wartość odrzucona, poprzednia wraca')
    await x.locator('.hz-se .ck').first.click(); await wait(pg, "() => /7\\s*z/.test(document.querySelector('.hz-mh').textContent)"); e = await sets(pg); ok(e[-1]['done'] and e[-1]['kg'] == 41.5, f'{tag}: odhaczenie kaflem')
    await x.get_by_role('button', name=re.compile('skopiuj wartości serii 1 do serii 2')).click(); await pg.wait_for_timeout(250); e = await sets(pg); ok(e[-1]['set'] == 2 and e[-1]['kg'] == 41.5, f'{tag}: „Kopiuj serię 1 do 2” ({e[-1]})')
    await x.locator('.hz-se .ck').first.click(); await wait(pg, "() => /6\\s*z/.test(document.querySelector('.hz-mh').textContent)"); ok((await sets(pg))[-1]['done'] is False, f'{tag}: ponowne dotknięcie cofa serię')
    # Czas: ręcznie, ±1 i stoper
    m = pg.locator('.hz-tmr input'); await m.fill('71'); await m.dispatch_event('change'); await pg.wait_for_timeout(250); s = await pg.evaluate(EV, 'train.session'); ok(s[-1]['date'] == DAY and s[-1]['minutes'] == 71, f'{tag}: minuty wpisane ręcznie ({s[-1]})')
    await pg.locator('.hz-tmr').get_by_role('button', name=re.compile('więcej|plus|\\+1|dłuż', re.I)).click(); await pg.wait_for_timeout(250); s = await pg.evaluate(EV, 'train.session'); ok(s[-1]['minutes'] == 72, f'{tag}: +1 minuta')
    # Technika, zasady, zmiana dnia
    await x.locator('.hz-more summary').click(); await x.locator('.hz-tech .bodymap').first.wait_for(); ok('Kolana' in clean(await x.locator('.hz-tech').text_content()) or len(await x.locator('.hz-tech li').all()) > 3, f'{tag}: technika z mapą mięśni i listą błędów')
    await pg.locator('.hz-wt-d').nth(2).click(); await pg.wait_for_selector('.hz-nt .hz-stp'); h = clean(await text(pg, '.hz-mh')); ok('d=2027-01-13' in pg.url and 'Rower + ABS' in h, f'{tag}: wybór dnia z tygodnia')
    await pg.locator('.hz-wt-d').nth(3).click(); await wait(pg, "() => location.hash.includes('d=2027-01-14')"); await wait(pg, "() => document.querySelector('.hz-mh').textContent.includes('Bez treningu')"); ok('Bez treningu' in clean(await text(pg, '.hz-mh')), f'{tag}: następny dzień — bez treningu, sauna')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_zgodnosc(pw):
    (a, e1), (h, e2) = await asyncio.gather(sequence(pw, 'instrument'), sequence(pw, 'horyzont')); ok(a == h and len(h) >= 5, f'zapisy: te same zdarzenia w „Poprzednim” i „Horyzoncie” ({len(h)})' if a == h else f'zapisy różnią się: {a} | {h}'); ok(not e1 + e2, f'zapisy: brak błędów w konsoli ({(e1 + e2)[:2]})')

async def run_skupienie(pw, w, engine='chromium'):
    tag = f'Skupienie treningu {w} px {engine}'; b, pg, errs = await boot(pw, w, 'dark', at(*D), data=False, engine=engine); await seed(pg, DAY, '18:40', study=False); n0 = len(await sets(pg)); F = '.hz-scene.is-train'
    await go(pg, 'trening', '.hz-se'); await pg.locator('.hz-mh').get_by_role('link', name='Tryb skupienia').first.click(); await pg.wait_for_selector(f'{F} h1'); h = lambda: text(pg, f'{F} h1'); pos = lambda: text(pg, f'{F} .hz-fx-n b'); num = pg.locator('.hz-num-in')
    ok(await h() == PLAN[1][0]['name'] and await pos() == 'Seria 3 z 3' and await num.nth(0).input_value() == '32,5' and await pg.locator('.hz-num-in.is-hint').count() == 2, f'{tag}: następna seria z szarymi podpowiedziami')
    ok(await pg.locator('.hz-fx-tw > span').count() == len(PLAN) and await pg.locator('.hz-fx-tw .is-on').count() == 5 and await pg.locator('.hz-tips li').count() >= 3, f'{tag}: wieże ćwiczeń, wskazówki techniki obok')
    # Krok zapisuje się po 900 ms jako szkic; szybkie kliknięcia to jeden zapis
    for _ in range(2): await pg.get_by_role('button', name='Ciężar: więcej').click()
    a = len(await sets(pg)); await pg.clock.run_for(1000); await pg.wait_for_timeout(200); e = await sets(pg); ok(a == n0 and len(e) == n0 + 1 and e[-1]['kg'] == 37.5 and not e[-1]['done'], f'{tag}: dwa kroki po 2,5 kg — jeden zapis po chwili ({e[-1]})')
    await pg.get_by_role('button', name='RIR 3').click(); await wait(pg, "() => document.querySelector('.hz-fx-rir [aria-pressed=true]')?.textContent === '3'"); await pg.evaluate('document.activeElement.blur()'); await pg.keyboard.press('Enter'); await wait(pg, "t => document.querySelector('.hz-fx-u h1').textContent.replace(/\\u00a0/g, ' ') === t", PLAN[2][0]['name']); e = await sets(pg)
    ok(e[-1]['done'] and e[-1]['kg'] == 37.5 and e[-1]['reps'] == 12 and e[-1]['rir'] == 3, f'{tag}: Enter zapisuje serię z ciężarem, powtórzeniami i RIR ({e[-1]})')
    # Przerwa: wieże minut, +30 s, wyjście i powrót, koniec, pominięcie
    r = pg.locator('.hz-fx-p'); await r.wait_for(); t = clean(await r.text_content()); ok(re.search(r'\d:\d\d ?przerwy z 2 min', t) and await r.locator('.hz-mn i').count() == 24, f'{tag}: przerwa z planu poprzedniego ćwiczenia ({t[:60]})')
    sec = lambda s: int(s.split(':')[0]) * 60 + int(s.split(':')[1]); clk = lambda: r.locator('b').first.text_content(); await pg.clock.run_for(1000); a = sec(await clk()); await pg.get_by_role('button', name='Wydłuż przerwę o 30 s').click(); c = sec(await clk()); ok(28 <= c - a <= 31 and await r.locator('.hz-mn i').count() == 30, f'{tag}: +30 s ({a} → {c})')
    await pg.keyboard.press('Escape'); await pg.wait_for_selector('.hz-se'); await pg.clock.run_for(20000); await pg.evaluate('history.back()'); await r.wait_for(); d = sec(await clk()); ok(15 <= c - d <= 25, f'{tag}: przerwa biegnie po wyjściu ({c} → {d})')
    await pg.clock.run_for((d + 3) * 1000); ok('is-ready' in await r.get_attribute('class') and 'możesz zaczynać' in await r.text_content(), f'{tag}: koniec przerwy')
    await pg.get_by_role('button', name='Pomiń przerwę').click(); await r.wait_for(state='detached'); ok(await pg.locator('.hz-fx-tw').count() == 1, f'{tag}: po pominięciu wraca panorama sesji')
    # Strzałki, cofnięcie, technika, pole
    await pg.keyboard.press('ArrowLeft'); await wait(pg, "() => document.querySelector('.hz-fx-n b').textContent === 'Seria 3 z 3'"); await pg.get_by_role('button', name='Wykonana, cofnij').click(); await pg.get_by_role('button', name='Seria wykonana').wait_for(); ok((await sets(pg))[-1]['done'] is False, f'{tag}: cofnięcie serii')
    await pg.get_by_role('button', name=re.compile('^Technika i mięśnie')).click(); await pg.wait_for_selector('dialog[open]'); await pg.keyboard.press('Escape'); await wait(pg, "!document.querySelector('dialog[open]')"); ok(await pg.locator(F).count() == 1, f'{tag}: okno techniki, Esc zamyka tylko okno')
    if w < 700 and engine == 'chromium':
        box = await pg.locator(f'{F} .hz-num-o').bounding_box(); cdp = await pg.context.new_cdp_session(pg); y = box['y'] + 6
        for kind, x in [('touchStart', 60)] + [('touchMove', x) for x in range(80, 330, 25)] + [('touchEnd', None)]: await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if x is None else [{'x': x, 'y': y}]})
        await wait(pg, "t => document.querySelector('.hz-fx-u h1').textContent.replace(/\\u00a0/g, ' ') === t", PLAN[2][0]['name']); ok((await sets(pg))[-1]['done'] is True, f'{tag}: przesunięcie w prawo zapisuje serię')
    # Do końca sesji i dzień bez ćwiczeń
    for _ in range(TOTAL + 2):
        z = pg.locator(F).get_by_role('button', name='Seria wykonana')
        if not await z.count(): break
        c = await h() + await pos(); await z.click(); await wait(pg, "c => (document.querySelector('.hz-scene h1')?.textContent || '').replace(/\\u00a0/g, ' ') + (document.querySelector('.hz-fx-n b')?.textContent || '') !== c", c)
    t = clean(await text(pg, F)); ok('Wszystkie serie wykonane' in t and f'{TOTAL} z {TOTAL} serii' in t and 'objętości' in t, f'{tag}: koniec sesji z podsumowaniem ({t[:110]})')
    await pg.get_by_role('link', name='Zakończ', exact=True).click(); await pg.wait_for_selector('.hz-se'); ok('Sesja ukończona' in await text(pg, '.hz-mh'), f'{tag}: nagłówek „Sesja ukończona”')
    await go(pg, 'trening?v=fokus&d=2027-01-14', '.hz-fx-e'); ok('Dzień bez ćwiczeń' in await text(pg, '.hz-fx-e'), f'{tag}: dzień bez ćwiczeń'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_liczby(pw, w):
    tag = f'Trening, liczby {w} px'; b, pg, errs = await boot(pw, w, 'light', at(*D), data=False); await seed(pg, DAY, '18:40', study=False); S = [x['d'] for x in events(DAY, '18:40', study=False) if x['t'] == 'train.set']; M = [x['d'] for x in events(DAY, '18:40', study=False) if x['t'] == 'train.session']
    days = {x['date'] for x in S} | {x['date'] for x in M}; vol = round(sum((x['kg'] or 0) * x['reps'] for x in S)); mins = sum(x['minutes'] for x in M); num = lambda n: f'{n:,}'.replace(',', ' ') if n >= 10000 else str(n)
    await go(pg, 'trening?v=stat', '.hz-tab'); t = clean(await text(pg, '.hz-mh')); ok(re.search(rf'{len(days)} ?trening', t) and num(vol) + ' kg' in t and f'{mins // 60} h {mins % 60:02d} min' in t and str(len(S)) in t, f'{tag}: statystyki — {len(days)} treningów, {vol} kg, {mins} min, {len(S)} serii ({t[:150]})')
    await pg.locator('.hz-mus').get_by_role('link', name='28 dni').click(); await wait(pg, "() => location.hash.includes('r=28')"); a = await pg.locator('.hz-mus-l li').count(); ok(a >= 10, f'{tag}: serie na mięsień z 28 dni ({a})')
    n = PLAN[0][0]['name']; await pg.get_by_role('combobox', name='Ćwiczenie').select_option(n); await wait(pg, "n => document.querySelector('.hz-pst .hz-scn h2, .hz-pst .hz-scn h3')?.textContent.replace(/\\u00a0/g, ' ') === n", n); k = len({x['date'] for x in S if x['ex'] == PLAN[0][0]['id']}); ok(await pg.locator('.hz-pst tbody tr').count() == k, f'{tag}: postęp ćwiczenia — {k} sesji')
    s = pg.get_by_role('slider').first; await s.focus(); await pg.keyboard.press('Home'); a = await s.get_attribute('aria-valuetext'); await pg.keyboard.press('End'); z = await s.get_attribute('aria-valuetext'); ok('23.11' in a and '11.01' in z, f'{tag}: suwak tygodni ({a} | {z})')
    await go(pg, 'trening?v=historia', '.hz-hs'); ok(await pg.locator('.hz-hs').count() == 12, f'{tag}: 12 ostatnich sesji'); await pg.get_by_role('button', name=re.compile('^Pokaż starsze: ')).click(); ok(await pg.locator('.hz-hs').count() == 32, f'{tag}: „Pokaż starsze”')
    s = pg.locator('.hz-mh .hz-pb'); await s.focus(); await pg.keyboard.press('End'); await pg.keyboard.press('ArrowLeft'); await pg.keyboard.press('Enter'); await wait(pg, "() => location.hash.includes('d=2027-01-11')"); ok(True, f'{tag}: Enter na panoramie otwiera dzień'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()
    b, pg, errs = await boot(pw, w, 'dark', at(*D), data=False); await go(pg, 'trening?v=stat', '.hz-scene'); x = await text(pg, 'main'); await go(pg, 'trening?v=historia', '.hz-scene'); y = await text(pg, 'main'); ok('Brak zapisanych treningów' in x and 'Brak zapisanych treningów' in y and not errs, f'{tag}: puste stany'); await b.close()

PARTS = {'sesja': lambda pw: [run_zgodnosc(pw), run_sesja(pw, 390), run_sesja(pw, 1280)], 'skupienie': lambda pw: [run_skupienie(pw, 390), run_skupienie(pw, 1280)], 'liczby': lambda pw: [run_liczby(pw, 390), run_liczby(pw, 1280)],
  'webkit': lambda pw: [run_sesja(pw, 390, 'webkit'), run_skupienie(pw, 390, 'webkit')]}
async def main():
    want = sys.argv[1:] or [k for k in PARTS if k != 'webkit']
    if bad_arg := set(want) - set(PARTS): sys.exit(f'Nieznane części: {sorted(bad_arg)}')
    async with async_playwright() as pw:
        jobs = [j for k in want for j in PARTS[k](pw)]
        for i in range(0, len(jobs), 3): await asyncio.gather(*jobs[i:i + 3])
    bad = [m for c, m in results if not c]
    print(f'\nHoryzont, Trening: {len(results)} kontroli, błędów: {len(bad)}'); sys.exit(1 if bad else 0)

if __name__ == '__main__': asyncio.run(main())
