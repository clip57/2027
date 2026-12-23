"""D-129 „Horyzont”: Dieta, Suplementacja, Meal Prep i tryb gotowania. Zapisy porównane ze stylem „Poprzedni”, liczby z danymi planu, odhaczenia, minutnik, podgląd innego planu.
Uruchomienie: python3 tests/e2e/horyzont_dieta.py [zapisy] [gotowanie] [mealprep] [dieta] [suplementy]. Wygląd: horyzont_ekrany.py dieta suplementy mealprep. Dane syntetyczne."""
import asyncio, os, re, sys
os.environ.setdefault('LOOK', 'horyzont')
from horyzont import at, boot, ok, results
from horyzont_zapasy import evs, go, text, wait
from hz_seed import data, seed
from playwright.async_api import async_playwright

DAY = '2027-01-12'; D = (2027, 1, 12, 16, 40)
PLAN = next(p for p in data('diet')['plans'] if p['variant'] == 'T' and p['phase'] == 2); clicks = "s => document.querySelector(s).click()"
async def fresh(pw, w, look='horyzont', day=D):
    b, pg, errs = await boot(pw, w, 'dark', at(*day), look=look, data=False); await seed(pg, DAY, '16:40', study=False, train=False, stock=True); return b, pg, errs
hero = lambda pg: text(pg, '.hz-mh')

async def sequence(pw, look):
    hz = look == 'horyzont'; b, pg, errs = await fresh(pw, 390, look); pause = lambda: pg.wait_for_timeout(260)
    await go(pg, 'mealprep', '.hz-mp' if hz else '.prep-list'); ck = '.hz-mp-l .hz-steps .ck' if hz else '.prep-list input'
    for i in (0, 2, 0): await pg.locator(ck).nth(i).click(); await pause()
    gear = pg.get_by_text(re.compile('^Testy kalibracyjne')).first; await gear.click(); await pg.get_by_role('button', name='Zdany', exact=True).first.click(); await pause()
    await go(pg, 'suplementy', '.hz-mp' if hz else '.sp-all'); await pg.locator('.hz-mp.is-sup > .hz-btn' if hz else '.sp-all').first.click(); await pause()
    steps = [(e['date'], e['card'], e['idx'], e['done']) for e in await evs(pg, 'prep.step')]; tests = [(e['id'], e['date'], e['pass']) for e in await evs(pg, 'prep.test')]; sets = sorted((e['key'], e['value']) for e in await evs(pg, 'setting') if e['key'].startswith('supp.dose:'))
    await b.close(); return (steps, tests, sets), errs
async def run_zapisy(pw):
    (a, e1), (h, e2) = await asyncio.gather(sequence(pw, 'instrument'), sequence(pw, 'horyzont')); ok(a == h and len(h[0]) == 3 and len(h[1]) == 1 and len(h[2]) > 1, f'zapisy: te same zdarzenia kroków, testu i dawek w obu stylach ({a} | {h})'); ok(not e1 + e2, f'zapisy: brak błędów w konsoli ({(e1 + e2)[:2]})')

async def run_mealprep(pw, w):
    tag = f'Meal prep {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'mealprep', '.hz-mp'); t = await hero(pg); total = int(re.search(r'z (\d+) krok', t)[1]); num = lambda: pg.evaluate("+document.querySelector('.hz-mh-v').textContent.match(/^\\d+/)[0]")
    parts = [int(x) for x in re.findall(r'0 z (\d+)', t)][1:]; ok(await pg.locator('.hz-mw i').count() == total == await pg.locator('.hz-mp-l .hz-steps li').count() == sum(parts), f'{tag}: {total} kroków w nagłówku, na wieżach, na liście i w porach dnia {parts}')
    await pg.get_by_role('button', name='Krok wykonany').click(); await wait(pg, "() => document.querySelectorAll('.hz-mw .is-on').length === 1"); ok(await num() == 1 and await pg.locator('.hz-mp .ck[aria-checked=true], .hz-mp .ck[aria-pressed=true]').count() == 1, f'{tag}: „Krok wykonany” odhacza pierwszy krok w nagłówku i na karcie')
    n = await pg.locator('.hz-mp >> nth=0 >> .ck').count(); await pg.evaluate("document.querySelector('.hz-mp-l').dataset.t = '1'")
    for i in range(1, n): await pg.locator('.hz-mp >> nth=0 >> .ck').nth(i).click(); await wait(pg, "k => document.querySelectorAll('.hz-mw .is-on').length === k", i + 1)
    ok(await pg.locator('.hz-mp.is-done').count() == 1 and await pg.locator('.hz-mp >> nth=1').evaluate("e => e.classList.contains('is-now')") and await pg.locator('.hz-mp-l[data-t]').count() == 1, f'{tag}: karta wykonana, „teraz” przechodzi na następną bez przebudowy strony')
    s = await text(pg, '.hz-side2'); ok('Składniki na jutro' in s and 'Lista zakupów' in s and all(k in s for k in ('Naczynia: stałe przeznaczenie (15)', 'Urządzenia: zastosowanie (19)', 'Testy kalibracyjne (2)', 'Wkłady chłodzące (3)', 'Dlaczego tak')) and await pg.locator('.hz-side2 .hz-more').count() == 15, f'{tag}: składniki, 4 tabele i 11 uzasadnień')
    await pg.get_by_role('link', name='Następny dzień').click(); await wait(pg, "() => location.hash.includes('d=2027-01-13') && document.querySelector('.hz-dh')?.textContent.includes('13.01')"); await pg.wait_for_selector('.hz-mp'); ok('Środa 13.01' in await text(pg, '.hz-dh') and await num() == 0, f'{tag}: następny dzień ma własne kroki')
    await go(pg, 'mealprep?d=2026-11-23', '.hz-view'); t = await text(pg, 'main'); ok('Dziś bez diety' in t or 'bez diety' in t, f'{tag}: Dzień zero — tylko przygotowanie na jutro'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_gotowanie(pw, w):
    tag = f'Gotowanie {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'mealprep'); total = int(re.search(r'z (\d+) krok', await hero(pg))[1]); await pg.get_by_role('link', name='Tryb gotowania').click(); await pg.wait_for_selector('.is-cook h1'); at_ = lambda k: wait(pg, "k => document.querySelector('.hz-fx-n b')?.textContent === k", f'Krok {k} z {total}')
    await at_(1); first = await text(pg, '.is-cook h1'); ok(await pg.locator('.tabs:visible').count() == 0 and await pg.locator('.hz-fx-tw i').count() == total, f'{tag}: pełny ekran bez paska, {total} kroków na wieżach')
    await pg.keyboard.press('ArrowRight'); await at_(2); await pg.keyboard.press('ArrowLeft'); await at_(1); await pg.keyboard.press('Enter'); await at_(2); e = await evs(pg, 'prep.step'); ok(len(e) == 1 and e[0]['done'] and e[0]['date'] == DAY, f'{tag}: strzałki zmieniają krok, Enter zapisuje wykonanie i przechodzi dalej')
    await pg.get_by_role('button', name='Poprzedni krok').click(); await at_(1); ok('wykonany' in await text(pg, '.hz-fx-n'), f'{tag}: wykonany krok opisany'); await pg.get_by_role('button', name='Wykonany, cofnij').click(); await wait(pg, "() => !document.querySelector('.hz-fx-n').textContent.includes('wykonany')"); ok(await text(pg, '.is-cook h1') == first and len(await evs(pg, 'prep.step')) == 2, f'{tag}: cofnięcie zostawia ten sam krok')
    k = 1   # do kroku z minutnikiem
    while not await pg.locator('.hz-pa button', has_text=re.compile('^Start')).count(): await pg.get_by_role('button', name='Następny krok').click(); k += 1; await at_(k)
    m = int(re.search(r'(\d+) min', await pg.locator('.hz-pa button', has_text='Start').inner_text())[1]); await pg.locator('.hz-pa button', has_text='Start').click(); await pg.wait_for_selector('.hz-fx-pt'); await pg.clock.run_for(61000); left = await text(pg, '.hz-fx-pt b'); a, s = map(int, left.split(':')); ok((m - 1) * 60 - 4 <= a * 60 + s <= (m - 1) * 60, f'{tag}: minutnik {m} min odlicza ({left}), wieże pokazują minuty')
    await pg.keyboard.press('Escape'); await pg.wait_for_selector('.hz-mp'); ok(await pg.locator('.hz-steps .timer.is-run').count() == 1, f'{tag}: Esc wraca do Meal prep, odliczanie trwa na liście'); await pg.goto(pg.url.split('#')[0] + '#/mealprep?v=fokus'); await pg.wait_for_selector('.hz-fx-pt'); ok(await pg.locator('.hz-fx-n b').inner_text() == f'Krok {k} z {total}', f'{tag}: powrót do tego samego kroku z minutnikiem')
    await pg.locator('.hz-pa button', has_text='Zatrzymaj').click(); await pg.wait_for_selector('.hz-fx-tw'); ok(True, f'{tag}: „Zatrzymaj” przywraca kroki'); await pg.evaluate('document.activeElement.blur()')
    for _ in range(total * 2):   # każdy krok: Enter i czekanie na następny
        q = await pg.evaluate("document.querySelector('.hz-fx-n b')?.textContent || ''")
        if not q: break
        await pg.keyboard.press('Enter'); await wait(pg, "q => document.querySelector('.hz-fx-n b')?.textContent !== q", q)
    await pg.wait_for_selector('.hz-fx-e.is-end'); ok('Wszystkie kroki wykonane' in await text(pg, '.is-cook'), f'{tag}: po ostatnim kroku ekran zakończenia'); await go(pg, 'mealprep?d=2026-11-24&v=fokus', '.is-cook'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_dieta(pw, w):
    tag = f'Dieta {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'dieta'); t = await hero(pg); T = PLAN['total']; n = len(PLAN['meals']); pl = lambda x: f'{round(x):,}'.replace(',', ' ')
    ok(t.replace(' ', '').find(pl(T['kcal']).replace(' ', '') + 'kcal') >= 0 and all(f"{round(T[k])} g" in t for k in 'pcf'), f'{tag}: kcal i makroskładniki z planu ({t[:120]})'); ok(await pg.locator('.hz-ml > a').count() == n == await pg.locator('.hz-mp').count() and await pg.locator('.hz-ml .is-now').count() == 1 and await pg.locator('.hz-mp.is-now').count() == 1, f'{tag}: {n} posiłków, następny wyróżniony')
    ok(await pg.locator('.hz-mp .hz-sk li').count() == sum(len(m['items']) for m in PLAN['meals']), f'{tag}: komplet składników'); before = await pg.locator('.hz-ml .is-now').get_attribute('href'); await pg.clock.set_system_time(at(2027, 1, 12, 20, 30)); await pg.clock.run_for(65000); await wait(pg, "h => document.querySelector('.hz-ml .is-now')?.getAttribute('href') !== h", before); ok(True, f'{tag}: następny posiłek zmienia się z godziną')
    await pg.locator('.hz-pick a', has_text='Nietreningowy').click(); await wait(pg, "() => location.hash.includes('w=NT')"); await pg.wait_for_selector('.is-line'); ok('To podgląd: Faza 2, dzień nietreningowy' in await text(pg, '.is-line') and await pg.locator('.hz-ml .is-now').count() == 0, f'{tag}: podgląd innego planu nazwany, bez „następnego”'); await pg.get_by_role('link', name='Plan na dziś').click(); await wait(pg, "() => location.hash === '#/dieta' && !document.querySelector('.is-line')"); ok(True, f'{tag}: powrót do planu dnia')
    s = await text(pg, '.hz-side2'); ok(all(k in s for k in ('Składniki na wyczerpaniu', 'Różnice między fazami', 'Faza 2 → 0', 'Zamienniki', 'Przyprawy')), f'{tag}: prawa kolumna'); await go(pg, 'dieta?d=2026-11-23', '.is-line'); ok('bez diety' in await text(pg, '.is-line') or 'poza planem' in await text(pg, '.is-line'), f'{tag}: dzień bez diety opisany'); await go(pg, 'dieta?d=abc', '.is-line'); ok('Nieczytelna data' in await text(pg, '.is-line'), f'{tag}: błędna data w adresie'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_suplementy(pw, w):
    tag = f'Suplementacja {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'suplementy', '.hz-mp'); t = await hero(pg); total = int(re.search(r'z (\d+) dawek', t)[1]); num = lambda k: wait(pg, "k => +document.querySelector('.hz-mh-v').textContent.match(/^\\d+/)[0] === k", k)
    ok(await pg.locator('.hz-sp i').count() == total == await pg.locator('.hz-mp .hz-doses li').count(), f'{tag}: {total} dawek w nagłówku, na wykresie i na liście'); ok('następna za 35 min' in t and 'Bez odhaczenia' in t, f'{tag}: następna pora i pominięte ({t[:110]})')
    a = pg.locator('.hz-mh .hz-btn.is-main'); k = int(re.search(r'(\d+) daw', await a.inner_text())[1]); await a.click(); await num(k); ok(await pg.locator('.hz-sp i.is-on').count() == k and len([e for e in await evs(pg, 'setting') if e['key'].startswith('supp.dose:')]) == k, f'{tag}: „Przyjmij” zapisuje {k} dawki')
    await pg.locator('#toast, .toast').get_by_role('button', name=re.compile('Cofnij')).click(); await num(0); g = pg.locator('.hz-mp').nth(1); await g.locator('.ck').first.click(); await num(1); await g.get_by_role('button', name=re.compile('^Przyjęte wszystkie')).click(); await wait(pg, "() => document.querySelectorAll('.hz-mp.is-done').length === 1"); await g.get_by_role('button', name='Cofnij całą porę').click(); await num(0); ok(True, f'{tag}: jedna dawka, cała pora i cofnięcie')
    s = await text(pg, '.hz-side2'); ok(all(k in s for k in ('Regularność', 'Na ile wystarczy', 'Wszystkie preparaty')), f'{tag}: prawa kolumna'); n = len(await evs(pg, 'inv.move')); await pg.get_by_role('button', name=re.compile('^Kupione: ')).first.click(); await pg.wait_for_timeout(300); e = (await evs(pg, 'inv.move'))[n:]; ok(len(e) == 1 and e[0]['kind'] == 'purchase', f'{tag}: zakup opakowania jednym przyciskiem')
    await pg.get_by_role('link', name='Poprzedni dzień').click(); await wait(pg, "() => location.hash.includes('d=2027-01-11') && document.querySelector('main').textContent.includes('11.01')"); await pg.wait_for_selector('.hz-mp'); await pg.locator('.hz-mp .ck').first.click(); await num(1); await go(pg, 'suplementy', '.hz-rg'); ok(await pg.locator('.hz-rg li').count() > 5, f'{tag}: regularność po odhaczeniu wczorajszej dawki')
    await go(pg, 'suplementy?d=2027-01-14', '.hz-mp'); ok(await pg.locator('.hz-mp .ck:not([disabled])').count() == 0 and 'dawek' in await hero(pg), f'{tag}: przyszły dzień bez odhaczania'); await go(pg, 'suplementy?d=2026-11-23', '.hz-view'); ok('Dzień zero, bez suplementów' in await text(pg, 'main'), f'{tag}: Dzień zero'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

W = lambda f: lambda pw: [f(pw, 390), f(pw, 1280)]
PARTS = {'zapisy': lambda pw: [run_zapisy(pw)], 'gotowanie': W(run_gotowanie), 'mealprep': W(run_mealprep), 'dieta': W(run_dieta), 'suplementy': W(run_suplementy)}
async def main():
    want = sys.argv[1:] or list(PARTS)
    if bad_arg := set(want) - set(PARTS): sys.exit(f'Nieznane części: {sorted(bad_arg)}')
    async with async_playwright() as pw:
        jobs = [j for p in want for j in PARTS[p](pw)]
        for i in range(0, len(jobs), 3): await asyncio.gather(*jobs[i:i + 3])
    bad = [m for c, m in results if not c]; print(f'\nHoryzont, Dieta: {len(results)} kontroli, błędów: {len(bad)}'); sys.exit(1 if bad else 0)
if __name__ == '__main__': asyncio.run(main())
