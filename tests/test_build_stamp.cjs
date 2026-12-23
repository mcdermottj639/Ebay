'use strict';
// The build writes a UTC stamp. The bookkeeper publishes around 8:20 PM in New
// York, which is already tomorrow in UTC, so the plain date read a day ahead.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = fs.readFileSync(path.join(__dirname, '..', 'docs', 'app.js'), 'utf8');
const at = app.indexOf('  function buildStamp(');
const buildStamp = at < 0 ? null : new Function(app.slice(at, app.indexOf('\n  }\n', at) + 5) + 'return buildStamp;')();
const plain = s => s.replace(/\u202f/g, ' ');

test('an evening update shows the owner\'s day, not tomorrow\'s UTC date', () => {
  assert.equal(plain(buildStamp('Dec 17, 2026 · 02:13 UTC')), 'Dec 16, 2026 · 9:13 PM ET');
  assert.equal(plain(buildStamp('Jul 04, 2026 · 01:20 UTC')), 'Jul 3, 2026 · 9:20 PM ET');
  assert.equal(plain(buildStamp('Dec 12, 2026 · 14:08 UTC')), 'Dec 12, 2026 · 9:08 AM ET');
});
test('machine timestamps never reach the screen', () => {
  assert.equal(plain(buildStamp('2026-12-17T12:00:00Z')), 'Dec 17, 2026 · 7:00 AM ET');
  assert.equal(plain(buildStamp('2026-12-12T14:07:23.080317+00:00')), 'Dec 12, 2026 · 9:07 AM ET');
  // A day on its own stays that day.
  assert.equal(buildStamp('2026-12-12'), 'Dec 12, 2026');
});
test('a missing or unreadable stamp is left alone instead of inventing a date', () => {
  for (const v of [undefined, null, '']) assert.equal(buildStamp(v), '');
  assert.equal(buildStamp('sometime'), 'sometime');
});
test('the app applies it once at start and in the data sources sheet', () => {
  assert.match(app, /function boot\(data\) \{\s+data\.generated = buildStamp\(data\.generated\);/);
  assert.doesNotMatch(app, /esc\(data\.comps_as_of\|\|'Unknown'\)|esc\(\(data\.radar\|\|\{\}\)\.as_of\|\|'Unknown'\)/);
});
test('My numbers starts on the owner\'s own day, so an evening sale is not dated tomorrow', () => {
  // After 7 PM in New York the UTC day is already tomorrow. A comp dated tomorrow is
  // ignored as evidence, and a New Year's Eve sale would land in the next year.
  const box = app.slice(app.indexOf('  function myNumbersBox('), app.indexOf('  function wireMyNumbers('));
  assert.match(box, /var today = Selling\.today\(\);/);
  assert.doesNotMatch(app, /new Date\(\)\.toISOString\(\)\.slice\(0, ?10\)/);
  const Selling = require(path.join(__dirname, '..', 'docs', 'selling.js'));
  const RealDate = Date, late = RealDate.parse('2026-12-31T21:30:00-05:00');
  global.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [late])); } static now() { return late; } };
  try {
    assert.equal(Selling.today(), '2026-12-31');
    assert.equal(Selling.soldEvidence({ year: '2025', my_sales: [{ d: Selling.today(), p: 144 }] }).count, 1);
    assert.equal(Selling.soldEvidence({ year: '2025', my_sales: [{ d: '2027-01-01', p: 144 }] }).count, 0);
  } finally { global.Date = RealDate; }
});
test('the card sheet writes its dates in words', () => {
  for (const raw of [/You sold this on ' \+ esc\(c\.sold_date/, /confirmed by email " \+ \(l\.confirmed_at/, /" on " \+ esc\(mineSold\.d\)/, /"myd">' \+ esc\(s\.d/])
    assert.doesNotMatch(app, raw);
  const M = require(path.join(__dirname, '..', 'docs', 'movement.js'));
  const card = { sku: 'T', asking_price: '60', price_basis: 'est_sold', price_series: [
    { d: '2026-10-31', p: 90, b: 'est_sold' }, { d: '2026-12-09', p: 60, b: 'est_sold', c: 1 }, { d: '2026-12-23', p: 60, b: 'est_sold' }] };
  const m = M.card(card, '1M', '2026-12-23');
  assert.equal(m.status, 'rebased');
  assert.equal(m.resetDate, '2026-12-09');
  assert.equal(m.reason, 'History restarted after a value or source correction on Dec 9, 2026.');
});
