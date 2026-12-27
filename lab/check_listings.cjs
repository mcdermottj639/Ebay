// Lab browser check, made-up cards only: Sell > On eBay, the "20%+ off" view,
// and flipping card to card from a flagged listing stays inside that view.
// Run: python3 lab/sample_catalog.py <day> sample.json
//      node lab/check_listings.cjs http://127.0.0.1:PORT/ sample.json
const { chromium } = require('playwright');
const fs = require('fs');
const [url, samplePath] = process.argv.slice(2);
const sample = fs.readFileSync(samplePath, 'utf8');
const SIZES = [[320, 690], [390, 844], [466, 677], [960, 676], [1280, 800]];
(async () => {
  const browser = await chromium.launch();
  const fails = [];
  let checks = 0;
  const ok = (cond, label) => { checks++; if (!cond) fails.push(label); };
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route('**/data.json*', r => r.fulfill({ contentType: 'application/json', body: sample }));
    const tag = w + 'x' + h + ' ';
    await page.goto(url + '#tab=sell', { waitUntil: 'networkidle' });
    await page.locator('.cv-segments button', { hasText: 'On eBay' }).click();
    const all = await page.locator('.listing-card').count();
    const chip = page.locator('.ask-gap-bar .fchip', { hasText: '20%+ off' });
    ok(await chip.count() === 1, tag + 'filter chip shown');
    const flagged = Number(await chip.locator('b').textContent());
    ok(flagged > 1 && flagged < all, tag + 'sample has some but not all asks flagged');
    const rail = async () => (await page.locator('.cv-card-count').first().textContent()).trim();
    const fits = async () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const details = () => page.locator('.listing-card [data-card-details]').first();
    await details().click();
    ok(await rail() === '1 of ' + all, tag + 'all listings: flip count is every listing');
    await page.goBack();
    await chip.click();
    ok(await page.locator('.listing-card').count() === flagged, tag + 'filter shows only flagged listings');
    ok(await page.locator('.listing-card .ask-evidence').count() === flagged, tag + 'each flagged listing has its offer line');
    ok(await fits(), tag + 'filtered list fits the screen');
    await details().click();
    ok(await rail() === '1 of ' + flagged, tag + 'flagged view: flip count is the flagged listings only');
    await page.locator('.cv-card-next').first().click();
    ok(await rail() === '2 of ' + flagged, tag + 'Next moves inside the flagged view');
    ok(await fits(), tag + 'card window fits the screen');
    await page.goBack();
    ok(await page.locator('.listing-card').count() === flagged, tag + 'Back returns to the flagged view');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    ok(bg && bg !== 'rgba(0, 0, 0, 0)', tag + 'background set');
    ok(errors.length === 0, tag + 'no page errors ' + errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
  console.log(JSON.stringify({ checks, failed: fails.length, fails }, null, 1));
  process.exit(fails.length ? 1 : 0);
})();
