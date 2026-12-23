"""Przeładowanie strony po zmianie ustawienia urządzenia (localStorage), z jedną powtórką, gdy zapis zgubiła przeglądarka.
Przy adresie file:// Chromium oddaje czasem po przeładowaniu localStorage sprzed chwili: ok. 1 raz na 90, a ze skryptem startowym testu, który sięga do localStorage, nawet co drugi raz;
po http — 0 strat (docs/PULAPKI.md, D-131). Powtórka tylko wtedy, gdy zniknął sam zapis. Zapis obecny, ale bez skutku na ekranie, to nadal błąd aplikacji, tak samo ponowna strata i każda strata po http."""

PAMIEC = '() => ({ ...localStorage })'

async def przeladuj(pg, sel, ponow, tag=''):
    """`sel` — element, na który czekać po przeładowaniu; `ponow` — funkcja, która jeszcze raz wybiera to samo przyciskami."""
    przed = await pg.evaluate(PAMIEC); await pg.reload(); await pg.wait_for_selector(sel)
    if not pg.url.startswith('file:'): return
    po = await pg.evaluate(PAMIEC); brak = sorted(k for k, v in przed.items() if po.get(k) != v)
    if not brak: return
    print('UWAGA', tag, 'zapis zgubiony przez przeglądarkę:', ', '.join(brak), '— jedna powtórka')
    await ponow(); await pg.wait_for_timeout(1500); await pg.reload(); await pg.wait_for_selector(sel)
