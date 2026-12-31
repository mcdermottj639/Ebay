"""Render and exercise the value-movement journey in an isolated browser.

Run: python tests/browser_movement.py
Requires Playwright + Chromium. Never writes catalog or marketplace data.
"""
import copy
import functools
import json
import os
import shutil
import tempfile
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / 'artifacts' / 'movement'
ARTIFACTS.mkdir(parents=True, exist_ok=True)
checks = []


def check(condition, label):
    assert condition, label
    checks.append(label)


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0),
                            functools.partial(QuietHandler, directory=str(ROOT / 'docs')))
source = json.loads((ROOT / 'docs/data.json').read_text())
template = copy.deepcopy(next(c for c in source['cards'] if not c['sold'] and not c['my_sales']))
def synthetic_card(sku, player, value, cost, team, sport='Football', image=''):
    card = copy.deepcopy(template)
    card.update(sku=sku, player=player, asking_price=str(value), cost=str(cost),
                year='2026', brand='Fixture', set='UI Lab', card_number=sku.split('-')[-1],
                parallel='Synthetic', insert='', team=team, sport=sport, title=player+' synthetic test card',
                line='2026 Fixture · UI Lab · '+sku, image=image, sold=False, sold_price='',
                sold_date='', listed=False, owner_listing=None, my_sales=[], notes='',
                est_price='', est_basis='', reviewed_price=False, price_basis='asking',
                price_series=[{'d':'2026-11-01','p':float(value)-5,'b':'asking','applied':True},
                              {'d':'2026-11-08','p':float(value),'b':'asking','applied':True}])
    return card

# The browser never serves the repository catalog. This compact fixture keeps
# the real schema and the app's meaningful UI states without owner records.
real = {k:copy.deepcopy(v) for k,v in source.items() if k not in ('cards','history','targets','radar')}
real['generated'] = 'Synthetic UI fixture'
real['history'] = []
real['targets'] = []
real['radar'] = {}
real['cards'] = [
    synthetic_card('CARD-0019','CJ Stroud',117.50,60,'Houston Texans',image='./img/CARD-0019.jpg'),
    synthetic_card('CARD-0020','CJ Stroud',40,20,'Houston Texans'),
    synthetic_card('CARD-0021','CJ Stroud',30,15,'Houston Texans'),
    synthetic_card('CARD-0022','CJ Stroud',20,10,'Houston Texans'),
    synthetic_card('CARD-0023','CJ Stroud',16.98,8,'Houston Texans'),
]
for index,(team,sport,value) in enumerate([
        ('Philadelphia Eagles','Football',250),('Kansas City Chiefs','Football',210),
        ('Buffalo Bills','Football',175),('Dallas Cowboys','Football',140),
        ('San Francisco 49ers','Football',115),('New York Yankees','Baseball',90),
        ('Los Angeles Dodgers','Baseball',72),('Boston Celtics','Basketball',55),
        ('Los Angeles Lakers','Basketball',35)],1):
    real['cards'].append(synthetic_card(f'UI-{index:02d}',f'Fixture Holder {index}',value,
                                       max(5,value/2),team,sport))
summary = copy.deepcopy(real.get('summary', {}))
summary.update(total_cards=len(real['cards']), physical=len(real['cards']), merch=0,
               sold=0, listed=0, total_value=sum(float(c['asking_price']) for c in real['cards']),
               total_cost=sum(float(c['cost']) for c in real['cards']), revenue=0,
               realized_profit=0, realized_gross=0)
real['summary'] = summary
fixture = copy.deepcopy(real)

synthetic_root = Path(tempfile.mkdtemp(prefix='card-vault-ui-'))
shutil.copytree(ROOT / 'docs', synthetic_root / 'docs',
                ignore=shutil.ignore_patterns('data.json', 'img'))
(synthetic_root / 'docs' / 'data.json').write_text(json.dumps(real), encoding='utf-8')
(synthetic_root / 'docs' / 'img').mkdir(exist_ok=True)
server.server_close()
server = ThreadingHTTPServer(('127.0.0.1', 0),
                            functools.partial(QuietHandler, directory=str(synthetic_root / 'docs')))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
# CJ Stroud player total from the live data, so a weekly reprice never needs a test edit.
STROUD_TOTAL = '${:,.2f}'.format(sum(round(float(c['asking_price']) * 100) for c in real['cards']
                                     if c.get('player') == 'CJ Stroud' and not c['sold']
                                     and c.get('asking_price') not in (None, '')) / 100)
fixture['cards'] = []
for sku, player, value, overlay, history in [
        ('UI-UP', 'Fixture Riser', 120, '', True),
        ('UI-DOWN', 'Fixture Faller', 80, '', True),
        ('UI-NEW', 'Fixture New Card', 50, '', False),
        ('UI-SOURCE', 'Fixture New Source', 400, '100', True)]:
    c = copy.deepcopy(template)
    c.update(sku=sku, player=player, asking_price=str(value), est_price=overlay,
             price_basis='est_sold', reviewed_price=False, sold=False, listed=False,
             my_sales=[], owner_listing=None, image='', cost='100',
             price_series=[{'d': d, 'p': 100 if d != '2026-11-07' or overlay else value,
                            'b': 'est_sold', 'applied': d == '2026-11-07'}
                           for d in ['2026-10-03', '2026-10-10', '2026-10-17',
                                     '2026-10-24', '2026-10-31', '2026-11-07']] if history else [])
    fixture['cards'].append(c)
fixture['summary'].update(total_cards=4, physical=4, sold=0, listed=0,
                          total_value=650, total_cost=400, revenue=0, realized_profit=0)


def settled(page):
    """Wait until the page height and scroll position hold still for ten frames,
    so a position read next is the one the app saves when a card opens."""
    page.evaluate("""() => new Promise(done => {
      let last = '', same = 0, left = 300;
      (function look() {
        const now = scrollY + '/' + document.documentElement.scrollHeight;
        same = now === last ? same + 1 : 0; last = now;
        if (same >= 10 || !--left) done(); else requestAnimationFrame(look);
      })();
    })""")


def overflow(page, label):
    check(page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), label)


def check_palette(page, theme):
    # Exercise the rendered map and keyboard-accessible legend, including the
    # active tile's inset ring. Use the actual font and panel colors in each mode.
    page.locator('.ix-legend button').first.click()
    page.locator('.ix-item[aria-pressed="true"]').wait_for()
    ratings = page.locator('.ix-block').evaluate(r"""root => {
        const css = node => getComputedStyle(node);
        const rgb = color => color.match(/\d+/g).map(Number);
        const luminance = color => rgb(color).slice(0,3).reduce((sum, v, i) => {
            const c = v / 255;
            return sum + [.2126,.7152,.0722][i] * (c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
        }, .05);
        const contrast = (a, b) => Math.max(luminance(a)/luminance(b), luminance(b)/luminance(a));
        const gold = color => { const [r,g,b] = rgb(color); return r > g && g > b; };
        const tab = css(root.querySelector('.ix-tabs [aria-pressed=true]'));
        const tiles = [...root.querySelectorAll('.ix-item > span')];
        const legend = [...root.querySelectorAll('.ix-legend i')].map(n => css(n).backgroundColor);
        const fills = tiles.map(tile => css(tile).backgroundColor);
        const selected = root.querySelector('.ix-item[aria-pressed=true] > span');
        return {
            panel: Math.min(...tiles.map(t => contrast(css(t).backgroundColor, css(t.closest('.ix-box')).backgroundColor))),
            text: Math.min(...tiles.flatMap(t => [...t.querySelectorAll('b,small')].map(n => contrast(css(n).color, css(t).backgroundColor)))),
            tab: contrast(tab.color,tab.backgroundColor),
            colors: gold(tab.backgroundColor) && fills.every(c => gold(c) && legend.includes(c)),
            distinct: new Set(fills).size,
            labels: tiles.every(t => t.parentNode.title && t.parentNode.getAttribute('aria-label')),
            ring: css(selected).boxShadow.includes(css(selected).color)
        };
    }""")
    check(ratings['colors'] and ratings['distinct'] == 9 and ratings['labels'],
          f'{theme}: all nine labeled map tiles and swatches use gold through bronze')
    check(ratings['text'] >= 4.5 and ratings['tab'] >= 4.5 and ratings['panel'] >= 3 and ratings['ring'],
          f'{theme}: map text, selected tab, tile contrast and selection ring {ratings}')


def check_card_values(browser, scan):
    # Prices are strings in the snapshot. Neither a missing price nor a zero
    # should become a different amount on the way to a single-card detail.
    values = [
        ('High', '117.50', '93.15', '+$24.35'),
        ('Edge', '100', '0', '+$100.00'),
        ('Low', '99.99', None, 'Needs your cost'),
        ('Zero', '0', '10', '−$10.00'),
        ('Unknown', None, '10', 'Needs saved value'),
    ]
    sample = copy.deepcopy(fixture)
    sample['cards'] = [
        dict(template, sku=sku, player='Sample '+sku, is_merch=False, image=scan,
             asking_price=value, cost=cost, sold=False, my_sales=[], price_series=[],
             listed=sku == 'High', owner_listing={'status':'listed','asking_price':'112.25'} if sku == 'High' else None)
        for sku, value, cost, _ in values]
    sample['summary'].update(total_cards=5, physical=5, listed=1, total_value=317.49, total_cost=113.15)
    page = browser.new_page(viewport={'width': 390, 'height': 844}, service_workers='block')
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.add_init_script('window.__CARD_DATA__=' + json.dumps(sample) + ';')
    page.goto(base + '#tab=today', wait_until='networkidle')
    page.get_by_role('button', name='Player', exact=True).click()
    for sku, value, cost, gross in values:
        price = f'${float(value):.2f}' if value is not None else '—'
        page.get_by_role('button', name=f'Select Sample {sku} {sku}', exact=True).click()
        footer = page.locator('.ex-footer button').nth(1)
        check(footer.inner_text() == ('Price unknown' if value is None else 'Card ' + price),
              f'{sku}: Player footer distinguishes unknown and zero')
        check(page.locator('.ex-paging [aria-pressed=true]').count() == 1,
              f'{sku}: just one scan selected')
        footer.click()
        detail = page.locator('#modal .value-block')
        check(detail.locator('.foil-text').inner_text() == price, f'{sku}: exact saved price')
        stats = detail.locator('.stat-tile')
        if cost is not None:
            check(stats.nth(0).locator('.st-v').inner_text() == f'${float(cost):.2f}', f'{sku}: exact cost')
        check(gross in stats.nth(1).inner_text() and 'Infinity' not in detail.inner_text(),
              f'{sku}: gross profit and missing value explanation')
        if sku == 'High':
            check(stats.nth(2).locator('.st-v').inner_text() == '$112.25', 'Exact listed ask')
        page.go_back()
        page.locator('#modal').wait_for(state='hidden')
    page.locator('.ex-player-open').click()
    search = page.get_by_label('Search inventory')
    search.fill('Unknown')
    check('— saved value' in page.locator('.cv-gallery .inv-count').inner_text(), 'No fabricated zero total')
    search.fill('Sample')
    check('$317.49' in page.locator('.cv-gallery .inv-count').inner_text(), 'Filtered total preserves cents')
    for mode, selector in [('Grid','.tile-money'), ('List','.row-money')]:
        if mode == 'List':
            page.get_by_role('button', name='Reset', exact=True).click()
            page.get_by_role('button', name='List', exact=True).click()
        for sku, value, _, _ in values:
            row = page.locator(f'.cv-gallery [data-sku="{sku}"]')
            price = f'${float(value):.2f}' if value is not None else '—'
            check(row.locator(selector + ' > b').inner_text() == price, f'{mode} {sku}: exact price')
            if mode == 'Grid':
                label = price if value is not None else 'no saved value'
                check(label in row.get_attribute('aria-label'), f'{sku}: exact accessible price')
        chip = page.locator('.cv-gallery [data-sku="High"] .ask-chip.down')
        check(chip.get_attribute('title') == 'eBay ask $112.25 vs saved value $117.50' and '−' in chip.inner_text(),
              f'{mode}: ask tooltip retains both prices and loss sign')
        if mode == 'Grid':
            for theme, color in [('dark', 'rgb(255, 173, 92)'), ('light', 'rgb(145, 55, 8)')]:
                if theme == 'light':
                    page.locator('#themebtn').click()
                check(chip.evaluate('n => getComputedStyle(n).color') == color, f'{theme}: copper loss chip')
    check(not errors, f'pricing fixture JavaScript errors: {errors}')
    page.close()


try:
    with sync_playwright() as pw:
        kwargs = {'headless': True}
        if os.environ.get('CHROMIUM_PATH'):
            kwargs['executable_path'] = os.environ['CHROMIUM_PATH']
        browser = pw.chromium.launch(**kwargs)
        # Check a new installation and the user's saved choice before forcing
        # explicit themes for the rest of the layout matrix.
        page = browser.new_page(viewport={'width':390,'height':844}, service_workers='block')
        page.goto(base, wait_until='networkidle')
        modes = [('dark', '#050404', '#eac56c'), ('light', '#f4eee1', '#775309')]
        for step, (mode, chrome, accent) in enumerate([*modes, modes[0]]):
            if step:
                page.locator('#themebtn').click()
                page.reload(wait_until='networkidle')
            page.locator('.ex-stage').wait_for()
            check(page.locator('html').get_attribute('data-theme') == mode,
                  f'{mode} theme at startup')
            check(page.locator('meta[name="theme-color"]').get_attribute('content') == chrome,
                  f'{mode} browser color matches the vault')
            check(page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--gold-300').trim()") == accent,
                  f'{mode} gold palette survives later rules')
        page.close()
        # Real catalog: screenshots and full-page layouts in both themes.
        layouts = [(320, 740, 'dark', 'auto', 'phone'),
                   (390, 844, 'light', 'auto', 'phone'),
                   (320, 740, 'light', 'auto', 'phone'),
                   (390, 844, 'dark', 'auto', 'phone'),
                   (744, 900, 'light', 'book', 'book'),
                   (744, 900, 'dark', 'book', 'book'),
                   (744, 900, 'light', 'stack', 'stack'),
                   (744, 900, 'dark', 'stack', 'stack'),
                   (744, 900, 'light', 'auto', 'full'),
                   (951, 676, 'dark', 'auto', 'full'),
                   (1280, 900, 'dark', 'auto', 'full'),
                   (1280, 900, 'light', 'auto', 'full')]
        for width, height, theme, duo, split in layouts:
            page = browser.new_page(viewport={'width': width, 'height': height})
            errors = []
            page.on('pageerror', lambda err: errors.append(str(err)))
            page.add_init_script("localStorage.setItem('cv-theme-v64'," + json.dumps(theme) + ");" +
                                 "localStorage.setItem('cv-duo-layout'," + json.dumps(duo) + ");")
            page.goto(base + '#tab=today', wait_until='networkidle')
            check(page.evaluate('history.scrollRestoration') == 'manual',
                  f'{width}/{theme}/{duo}: app owns Back scroll restoration')
            check(page.locator('html').get_attribute('data-split') == split,
                  f'{width}/{theme}/{duo}: {split} layout active')
            page.get_by_role('button', name='Select CJ Stroud CARD-0019', exact=True).click()
            page.get_by_role('button', name='Player', exact=True).click()
            profile = page.locator('.ex-club-summary')
            check(page.locator('.ex-player-name').get_attribute('aria-label') == 'View 5 cards for CJ Stroud',
                  f'{width}/{theme}/{duo}: player action announces the card count')
            check(f'{STROUD_TOTAL} saved' in profile.inner_text(), f'{width}/{theme}/{duo}: player total is exact')
            check('5 held · 0 listed · 5 valued' in profile.inner_text(),
                  f'{width}/{theme}/{duo}: player coverage is visible')
            check(page.locator('.clubhouse .ex-front img').get_attribute('src') == './img/CARD-0019.jpg',
                  f'{width}/{theme}/{duo}: selected original scan stays exact')
            overflow(page, f'{width}/{theme}/{duo}: Clubhouse fits')
            check(page.locator('.clubhouse').evaluate("""stage=>{
              const info=stage.querySelector('.ex-bio').getBoundingClientRect();
              return info.top>=stage.querySelector('.ex-selector').getBoundingClientRect().bottom-1
                && info.bottom<=stage.querySelector('.ex-paging').getBoundingClientRect().top+1;
            }"""), f'{width}/{theme}/{duo}: player details do not cover the controls')
            actions = page.locator('.clubhouse .ex-footer')
            actions.evaluate("bar=>bar.scrollIntoView({block:'center',behavior:'instant'})")
            check(actions.evaluate("""bar=>Array.from(bar.children).every(b=>{
                const rect=b.getBoundingClientRect();
                return b.contains(document.elementFromPoint(rect.x+rect.width/2, rect.y+rect.height/2));
            })"""), f'{width}/{theme}/{duo}: each footer action is reachable')
            page.screenshot(path=str(ARTIFACTS / f'clubhouse-{split}-{width}-{theme}.png'), animations='disabled')
            page.get_by_role('button', name='View all 5', exact=True).click()
            check(page.get_by_label('Search inventory').input_value() == 'CJ Stroud',
                  f'{width}/{theme}/{duo}: grouped route keeps exact search')
            check(page.locator('.cv-gallery [data-sku^="CARD-"]').count() == 5,
                  f'{width}/{theme}/{duo}: grouped route shows five records')
            check(STROUD_TOTAL in page.locator('.cv-gallery .inv-count').inner_text(),
                  f'{width}/{theme}/{duo}: Inventory keeps exact profile value')
            check(page.locator('.updbar').count() == 0,
                  f'{width}/{theme}/{duo}: current app does not offer an older catalog version')
            if split in ('book', 'stack'):
                check(page.locator('.cv-gallery').is_visible() and page.locator('.cv-case-inspector').is_visible(),
                      f'{width}/{theme}/{duo}: both collection panes function')
            selected = page.locator('.cv-gallery [data-sku="CARD-0019"]')
            selected.scroll_into_view_if_needed()
            settled(page)
            before_scroll = page.evaluate('window.scrollY')
            selected.click()
            check(page.locator('#modal .detail-title').inner_text() == 'CJ Stroud',
                  f'{width}/{theme}/{duo}: selected record opens')
            check(page.locator('#modal .vb-value .foil-text').inner_text() == '$117.50',
                  f'{width}/{theme}/{duo}: card detail agrees with player and inventory')
            rail = page.locator('#modal .cv-card-review')
            check(rail.is_visible() and rail.locator('.cv-card-count').inner_text() == '1 of 5',
                  f'{width}/{theme}/{duo}: filtered review position is visible')
            check(rail.locator('.cv-card-prev').is_disabled(),
                  f'{width}/{theme}/{duo}: first filtered card has no previous record')
            rail.locator('.cv-card-next').click()
            page.wait_for_function("() => document.querySelector('#modal .cv-card-count')?.textContent.trim() === '2 of 5'")
            check(page.locator('#modal .detail-title').inner_text() != 'CJ Stroud' or
                  page.locator('#modal .detail-line').inner_text() != '2023 Prizm · Disco · #339',
                  f'{width}/{theme}/{duo}: next opens a different filtered record')
            check(page.locator('#modal .cv-card-count').inner_text() == '2 of 5' and
                  page.locator('#modal .cv-card-next').evaluate('button => button === document.activeElement'),
                  f'{width}/{theme}/{duo}: next keeps one dialog and announces position')
            page.locator('#modal .cv-card-prev').click()
            check(page.locator('#modal .detail-title').inner_text() == 'CJ Stroud' and
                  page.url.endswith('#sku=CARD-0019'),
                  f'{width}/{theme}/{duo}: previous restores the exact card and route')
            if split == 'full':
                check(not page.locator('.cv-case-inspector').is_visible(), 'Full opens one gallery')
                check(page.locator('#modal .cv-case-photo').bounding_box()['x'] <
                      page.locator('#modal .card-movement').bounding_box()['x'], 'Full pairs scan with history')
                before_trial = page.evaluate("localStorage.getItem('cv-selling-v1')")
                amount = page.locator('#modal .cv-amount')
                amount.fill('24.50')
                check('$24.50' in page.locator('.cv-trial-ledger').inner_text(), 'Trial retains cents')
                for layout in ['book', 'stack', 'full']:
                    page.locator(f'#modal [data-cv-layout="{layout}"]').click()
                    check(page.locator('html').get_attribute('data-split') == layout and
                          amount.input_value() == '24.50' and page.url.endswith('#sku=CARD-0019'),
                          f'{layout} keeps the trial and exact card')
                    check(page.locator('#modal').evaluate('m => m.scrollWidth <= m.clientWidth + 1'),
                          f'{layout} card stays in bounds at {width}')
                page.locator('.cv-reset').click()
                check(amount.input_value() == '117.50', 'Trial resets to saved value')
                check(page.evaluate("localStorage.getItem('cv-selling-v1')") == before_trial,
                      'Calculator never touches the saved plan')
            page.go_back(wait_until='networkidle')
            page.locator('.modal-wrap.open').wait_for(state='hidden')
            page.wait_for_function('(y) => Math.abs(window.scrollY - y) <= 1', arg=before_scroll)
            check(page.get_by_label('Search inventory').input_value() == 'CJ Stroud',
                  f'{width}/{theme}/{duo}: Back keeps player search')
            check(abs(page.evaluate('window.scrollY') - before_scroll) <= 1,
                  f'{width}/{theme}/{duo}: Back keeps collection scroll')
            check(page.locator('.value-overview').is_visible(), f'{width}/{theme}: overview renders')
            overflow(page, f'{width}/{theme}: Inventory fits')
            page.screenshot(path=str(ARTIFACTS / f'inventory-{width}-{theme}.png'), animations='disabled')
            if split == 'stack':
                gallery = page.locator('.cv-gallery')
                last = gallery.locator('button[data-sku]').last
                last.click()
                last.click()
                pane_y = gallery.evaluate('g => g.scrollTop')
                check(pane_y > 0, f'{theme}: scrolled the stacked collection pane')
                page.locator('#modal [data-period="1W"]').click()
                page.go_back(wait_until='networkidle')
                page.locator('.modal-wrap.open').wait_for(state='hidden')
                check(abs(gallery.evaluate('g => g.scrollTop') - pane_y) <= 1 and
                      last.get_attribute('aria-pressed') == 'true',
                      f'{theme}: Back after period change keeps selected row and pane scroll')
                page.get_by_role('button', name='With photos', exact=True).click()
                page.reload(wait_until='networkidle')
                check(gallery.locator('button[data-sku]').count() == 1 and
                      page.get_by_role('button', name='With photos', exact=True).get_attribute('aria-pressed') == 'true',
                      f'{theme}: reload keeps the player and photo filter together')
            page.get_by_label('Search inventory').fill('Stroud')
            check(selected.locator('.tile-money b').inner_text() == '$117.50',
                  f'{width}/{theme}/{duo}: search preserves grid value after Back')
            page.get_by_role('button', name='List', exact=True).click()
            check(selected.locator('.row-money > b').inner_text() == '$117.50',
                  f'{width}/{theme}/{duo}: list preserves edited search value')
            if width == 390 and theme == 'dark':
                page.get_by_role('button', name='1W', exact=True).click()
                page.get_by_role('button', name='List', exact=True).click()
                page.get_by_label('Sort inventory').select_option('drop')
                page.locator('.inv-list').scroll_into_view_if_needed()
                page.screenshot(path=str(ARTIFACTS / 'inventory-weekly-list.png'), animations='disabled')
            for name in ['Today', 'Sell', 'Buy', 'Results', 'Inventory']:
                page.get_by_role('navigation').get_by_role('button', name=name, exact=True).click()
                overflow(page, f'{width}/{theme}: {name} fits')
                if name == 'Results' and width == 390:
                    check_palette(page, theme)
            check(not errors, f'{width}/{theme}: no JavaScript errors: {errors}')
            page.close()

        # A player action must not widen to a keyword search on navigation or reload.
        sample = copy.deepcopy(fixture)
        name = 'Alex "Rocket" Test'
        scan = next(c['image'] for c in real['cards'] if c.get('image'))
        sample['cards'] = [dict(template, sku=sku, player=player, is_merch=merch,
                                image=scan if sku=='MATCH' else '', sold=False, my_sales=[],
                                owner_listing=None, listed=False, title='Alex Test', asking_price='117.50')
                           for sku, player, merch in [
                               ('MATCH',name,False), ('JUNIOR',name+' Jr.',False),
                               ('MEMORABILIA',name,True), ('TITLE','Other Player',False)]]
        page = browser.new_page(viewport={'width':320,'height':740}, service_workers='block')
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.add_init_script('window.__CARD_DATA__=' + json.dumps(sample) + ';')
        page.goto(base + '#tab=today', wait_until='networkidle')
        player_name = page.locator('.ex-player-name')
        check(player_name.get_attribute('aria-label') == f'Open {name} MATCH',
              'Display case announces the whole nickname and card')
        page.get_by_role('button', name='Player', exact=True).click()
        check(player_name.get_attribute('aria-label') == f'View 1 card for {name}',
              'Player action announces the count and whole nickname')
        page.get_by_role('button', name='View all 1', exact=True).click()
        def ids():
            return page.locator('.cv-gallery button[data-sku]').evaluate_all('els=>els.map(el=>el.dataset.sku)')
        check(ids() == ['MATCH'], 'Player excludes namesakes, merch and unrelated titles')
        check('$117.50' in page.locator('.cv-gallery .tile-money').inner_text(), 'Grid preserves cents')
        page.locator('.inventory-filters summary').click()
        page.get_by_placeholder('View name').fill('Player only')
        page.locator('.cv-saved button').click()
        page.reload(wait_until='networkidle')
        check(ids() == ['MATCH'], 'Exact group survives refresh')
        page.get_by_role('button', name='Player profile', exact=True).click()
        check(page.locator('.clubhouse .ex-player-name').inner_text().lower() == name.lower(),
              'Profile shortcut returns to original player')
        page.locator('.ex-player-name').click()
        check(ids() == ['MATCH'], 'Player name opens the same group')
        search = page.get_by_label('Search inventory')
        search.fill('Alex')
        check(len(ids()) == 4, 'Editing search returns to normal keyword matching')
        if not page.locator('.inventory-filters').evaluate('el => el.open'):
            page.locator('.inventory-filters summary').click()
        page.get_by_role('button', name='Player only', exact=True).click()
        check(ids() == ['MATCH'], 'Saved player view restores exact membership')
        page.get_by_role('button', name='Reset', exact=True).click()
        check(len(ids()) == 4 and search.input_value() == '', 'Reset restores the collection')
        check(not errors, f'grouped route JavaScript errors: {errors}')
        page.close()

        sell_sample = copy.deepcopy(sample)
        for index, card in enumerate(sell_sample['cards'][:3]):
            card['listed'] = True
            card['owner_listing'] = {
                'status': 'listed',
                'asking_price': str(140 - index * 10),
                'confirmed_at': '2026-12-18T12:00:00-05:00'
            }
        sell_sample['summary']['listed'] = 3

        # Required lab sizes: the changed review interaction must remain usable
        # on a compact phone, folded Duo, open Duo and desktop.
        for width, height, label in [(320,690,'narrow'),(466,677,'folded'),
                                     (960,676,'open'),(1280,800,'desktop')]:
            page = browser.new_page(viewport={'width':width,'height':height}, service_workers='block')
            errors = []
            page.on('pageerror', lambda err: errors.append(str(err)))
            page.add_init_script('window.__CARD_DATA__=' + json.dumps(sample) + ';')
            page.goto(base + '#tab=collection', wait_until='networkidle')
            cards = page.locator('.cv-gallery button[data-sku]')
            cards.first.click()
            check(page.locator('#modal .cv-card-review').is_visible(),
                  f'{label} {width}x{height}: review controls are visible')
            check(page.locator('#modal .cv-card-next').bounding_box()['y'] +
                  page.locator('#modal .cv-card-next').bounding_box()['height'] <= height,
                  f'{label} {width}x{height}: review controls clear the viewport edges')
            page.locator('#modal .cv-card-next').click()
            check(page.locator('#modal .cv-card-count').inner_text() == '2 of 4',
                  f'{label} {width}x{height}: one tap advances within the filtered set')
            page.keyboard.press('ArrowRight')
            check(page.locator('#modal .cv-card-count').inner_text() == '3 of 4',
                  f'{label} {width}x{height}: right arrow advances without leaving the dialog')
            page.keyboard.press('ArrowLeft')
            check(page.locator('#modal .cv-card-count').inner_text() == '2 of 4',
                  f'{label} {width}x{height}: left arrow returns within the filtered set')
            photo = page.locator('#modal .cv-case-photo')
            box = photo.bounding_box()
            photo.dispatch_event('pointerdown', {'pointerType':'touch','pointerId':7,
                                                 'clientX':box['x']+box['width']*.75,
                                                 'clientY':box['y']+box['height']*.5})
            photo.dispatch_event('pointerup', {'pointerType':'touch','pointerId':7,
                                               'clientX':box['x']+box['width']*.25,
                                               'clientY':box['y']+box['height']*.5})
            check(page.locator('#modal .cv-card-count').inner_text() == '3 of 4' and
                  not page.locator('.cv-case-dialog[open]').count(),
                  f'{label} {width}x{height}: swipe advances without opening photo zoom')
            page.locator('#modal .cv-card-prev').click()
            page.locator('#modal .cv-card-prev').click()
            page.get_by_role('button', name='Close card details', exact=True).click()
            page.locator('.modal-wrap.open').wait_for(state='hidden')
            check(cards.first.get_attribute('aria-pressed') == 'true',
                  f'{label} {width}x{height}: Back preserves the selected gallery record')
            overflow(page, f'{label} {width}x{height}: gallery and review rail fit')
            check(not errors, f'{label} {width}x{height}: no JavaScript errors: {errors}')
            page.close()

            listing = browser.new_page(viewport={'width':width,'height':height}, service_workers='block')
            listing_errors = []
            listing.on('pageerror', lambda err: listing_errors.append(str(err)))
            listing.add_init_script('window.__CARD_DATA__=' + json.dumps(sell_sample) + ';')
            listing.goto(base + '#tab=sell', wait_until='networkidle')
            listing.locator('.cv-segments button').filter(has_text='On eBay').click()
            rows = listing.locator('.listing-card')
            check(rows.count() == 3,
                  f'{label} {width}x{height}: listing review keeps the exact three-card set')
            check('Your ask' in rows.first.locator('.listing-prices').inner_text() and
                  'Saved value' in rows.first.locator('.listing-prices').inner_text() and
                  rows.first.locator('.premium').is_visible(),
                  f'{label} {width}x{height}: listing evidence stays visible before detail review')
            rows.first.get_by_role('button', name='Card details', exact=True).click()
            first_title = listing.locator('#modal .detail-title').inner_text()
            check(listing.locator('#modal .cv-card-count').inner_text() == '1 of 3',
                  f'{label} {width}x{height}: listing detail starts at the exact review position')
            listing.locator('#modal .cv-card-next').click()
            check(listing.locator('#modal .cv-card-count').inner_text() == '2 of 3' and
                  listing.locator('#modal .detail-title').inner_text() != first_title,
                  f'{label} {width}x{height}: listing review advances without returning to Sell')
            if width in (466, 960):
                listing.screenshot(path=ARTIFACTS / f'sell-review-{width}x{height}-dark.png',
                                   full_page=True, animations='disabled')
            overflow(listing, f'{label} {width}x{height}: dark listing review fits')
            listing.get_by_role('button', name='Close card details', exact=True).click()
            listing.locator('.modal-wrap.open').wait_for(state='hidden')
            listing.locator('#themebtn').click()
            check(listing.locator('html').get_attribute('data-theme') == 'light',
                  f'{label} {width}x{height}: Sell remains available in light theme')
            rows.first.get_by_role('button', name='Card details', exact=True).click()
            listing.locator('#modal .cv-card-next').click()
            check(listing.locator('#modal .cv-card-count').inner_text() == '2 of 3',
                  f'{label} {width}x{height}: listing review reopens at the exact set in light theme')
            if width in (466, 960):
                listing.screenshot(path=ARTIFACTS / f'sell-review-{width}x{height}-light.png',
                                   full_page=True, animations='disabled')
            overflow(listing, f'{label} {width}x{height}: light listing review fits')
            listing.get_by_role('button', name='Close card details', exact=True).click()
            listing.locator('.modal-wrap.open').wait_for(state='hidden')
            check(listing.locator('.cv-segments button').filter(has_text='On eBay').get_attribute('aria-pressed') == 'true',
                  f'{label} {width}x{height}: Back keeps the On eBay workflow')
            check(not listing_errors,
                  f'{label} {width}x{height}: listing review has no JavaScript errors: {listing_errors}')
            listing.close()

        check_card_values(browser, scan)

        # Deterministic behavior fixtures: known +20%, -20%, new/changed sources.
        page = browser.new_page(viewport={'width': 390, 'height': 844})
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.add_init_script('window.__CARD_DATA__=' + json.dumps(fixture) + ';' +
            "const RealDate=Date;window.Date=class extends RealDate{constructor(...a){super(...(a.length?a:['2026-11-14T02:00:00Z']));}static now(){return new RealDate('2026-11-14T02:00:00Z').getTime();}};" +
            "if(!localStorage.getItem('cv-selling-v1'))localStorage.setItem('cv-selling-v1',JSON.stringify({limit:25,plans:{},lots:[],preserve:'fixture'}));")
        page.goto(base + '#tab=collection', wait_until='networkidle')
        unchanged_store = page.evaluate("localStorage.getItem('cv-selling-v1')")
        page.get_by_role('button', name='1W', exact=True).click()
        check('+20.0%' in page.locator('.leader-card.up').inner_text(), 'weekly riser is +20%')
        check('−20.0%' in page.locator('.leader-card.down').inner_text(), 'weekly faller is -20%')
        check('Oct 31–Nov 7' in page.locator('.movement-coverage').inner_text(), 'weekly actual dates visible')
        page.get_by_role('button', name='Show Rising inventory', exact=True).click()
        check(page.locator('.inv-grid .slab-tile').count() == 1, 'Rising filter keeps only rising card')
        page.locator('.inv-grid [data-sku="UI-UP"]').click()
        check(page.locator('#modal .detail-title').inner_text() == 'Fixture Riser', 'exact card opens')
        check('+20.0%' in page.locator('.card-movement-value').inner_text(), 'detail shares selected week')
        page.locator('.card-movement [data-period="1M"]').click()
        check(page.locator('.card-movement [data-period="1M"]').get_attribute('aria-pressed') == 'true', 'detail month selected')
        page.get_by_role('button', name='Close card details', exact=True).click()
        page.locator('.modal-wrap.open').wait_for(state='hidden')
        check(page.locator('#view [data-period="1M"]').get_attribute('aria-pressed') == 'true', 'Close updates background period')
        check(page.locator('.inv-grid .slab-tile').count() == 1, 'Close retains movement filter')
        page.reload(wait_until='networkidle')
        check(page.locator('#view [data-period="1M"]').get_attribute('aria-pressed') == 'true', 'period survives reload')
        check(page.locator('.inv-grid .slab-tile').count() == 1, 'movement filter survives reload')
        page.get_by_role('button', name='Show All inventory', exact=True).click()
        page.get_by_role('button', name='List', exact=True).click()
        page.get_by_label('Sort inventory').select_option('gain')
        check(page.locator('.inv-list .card-row').first.get_attribute('data-sku') == 'UI-UP', 'gain sort puts unavailable last')
        page.get_by_label('Sort inventory').select_option('drop')
        check(page.locator('.inv-list .card-row').first.get_attribute('data-sku') == 'UI-DOWN', 'fall sort puts unavailable last')
        page.get_by_label('Search inventory').fill('Fixture New Source')
        check(page.locator('.inv-list .card-row').count() == 1, 'search filters exact card')
        check('New price source' in page.locator('.inv-list').inner_text(), 'source change is not a return')
        page.get_by_label('Search inventory').fill('no-match')
        page.get_by_role('button', name='Clear filters', exact=True).click()
        check(page.locator('.inv-list .card-row').count() == 4, 'clear restores all holdings')
        page.get_by_role('button', name='1Y', exact=True).click()
        check(page.locator('.movement-result strong').inner_text() == '—', 'insufficient year never becomes zero')
        check(page.locator('.inv-list .value-trend.unavailable').count() == 4, 'each missing year is explicit')
        page.get_by_role('button', name='1W', exact=True).click()
        page.locator('.inv-list [data-sku="UI-UP"]').click()
        page.reload(wait_until='networkidle')
        check(page.locator('#modal .detail-title').inner_text() == 'Fixture Riser', 'card deep link survives refresh')
        page.get_by_role('button', name='Close card details', exact=True).click()
        page.locator('.modal-wrap.open').wait_for(state='hidden')
        check(page.locator('.inventory').is_visible(), 'refreshed card returns to Inventory')
        check(page.evaluate("localStorage.getItem('cv-selling-v1')") == unchanged_store, 'owner plans untouched')
        check(not errors, f'fixture no JavaScript errors: {errors}')
        page.close()
        browser.close()
finally:
    server.shutdown()
    shutil.rmtree(synthetic_root, ignore_errors=True)
    (ARTIFACTS / 'checks.json').write_text(json.dumps(checks, indent=2))

print(json.dumps({'passed': len(checks), 'screenshots': len(list(ARTIFACTS.glob('*.png')))}, indent=2))
