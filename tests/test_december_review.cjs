'use strict';
// One test per bug found in the review of the December releases (v77 to v79).
// Each one fails on v79 without its fix. All records here are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const docs = path.join(__dirname, '..', 'docs');
const app = fs.readFileSync(path.join(docs, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(docs, 'vault.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// The source of one top-level helper inside the app's closure, or '' when it does not exist.
const fn = name => { const at = app.indexOf('\n  function ' + name + '('); return at < 0 ? '' : app.slice(at + 1, app.indexOf('\n  }\n', at) + 5); };

test('offline: the app opens from any of its own addresses, such as #tab=today or #sku=', async () => {
  const scope = 'https://vault.example.test/app/', handlers = {}, saved = new Map();
  const key = r => new URL(typeof r === 'string' ? r : r.url, scope).href.split('#')[0];
  const cache = { async addAll(list) { for (const p of list) saved.set(key(p), new Response('shell')); }, async put(r, v) { saved.set(key(r), v.clone()); }, async match(r) { return saved.get(key(r))?.clone(); } };
  const self = { registration: { scope }, addEventListener(t, f) { handlers[t] = f; }, async skipWaiting() {} };
  vm.runInNewContext(fs.readFileSync(path.join(docs, 'sw.js'), 'utf8'), { self, URL, caches: { open: async () => cache }, fetch: async () => { throw Error('Offline'); } });
  let work; handlers.install({ waitUntil(p) { work = p; } }); await work;
  for (const address of ['', 'index.html', '?u=9', '#tab=today', 'index.html#tab=sell', '#sku=TEST-1', '?u=9#tab=value']) {
    let reply; handlers.fetch({ request: { method: 'GET', url: scope + address, headers: new Headers() }, respondWith(p) { reply = p; }, waitUntil() {} });
    assert.ok(reply, 'nothing saved is offered for ' + (address || 'the plain address'));
    assert.equal(await (await reply).text(), 'shell', address);
  }
});

// A small reading of vault.css: the last value a selector gets at a given screen width.
const rules = (() => {
  const out = [];
  (function read(text, widths) {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf('{', i); if (open < 0) break;
      let depth = 1, end = open + 1; while (depth && end < text.length) { const c = text[end++]; if (c === '{') depth++; else if (c === '}') depth--; }
      const head = text.slice(i, open).split(';').pop().trim(), body = text.slice(open + 1, end - 1); i = end;
      if (head.startsWith('@media')) { if (!/prefers|hover|print|pointer|orientation|height/.test(head)) read(body, [...widths, head]); }
      else if (!head.startsWith('@')) out.push({ selectors: head.split(/,(?![^(]*\))/).map(s => s.trim()), body, widths });
    }
  })(css, []);
  return out;
})();
const applies = (list, w) => list.every(h => [...h.matchAll(/\((min|max)-width:\s*([\d.]+)px\)/g)].every(([, kind, n]) => kind === 'min' ? w >= +n : w <= +n));
function value(selector, prop, w) {
  let found;
  for (const r of rules) if (r.selectors.includes(selector) && applies(r.widths, w)) for (const d of r.body.split(';')) {
    const at = d.indexOf(':'), name = d.slice(0, at).trim(), v = d.slice(at + 1).trim(), box = prop.replace('-left', '');
    if (at < 0) continue;
    if (name === prop || name === box + '-inline') found = v.split(/\s+(?![^(]*\))/)[0];
    else if (prop.endsWith('-left') && name === box) { const p = v.split(/\s+(?![^(]*\))/); found = p[3] || p[1] || p[0]; }
  }
  return found;
}
const px = (v, w) => { const n = parseFloat(String(v).replace(/^max\(/, '')); return /vw/.test(v) ? n * w / 100 : n; };

test('no screen is wider than the phone: a chip row never reaches past the page padding', () => {
  for (const w of [320, 360, 368, 374, 375, 390, 430, 500, 679, 680, 820, 960, 999, 1000, 1280]) {
    const reach = -px(value('.chip-row', 'margin-left', w), w), gutter = px(value('main', 'padding-left', w), w);
    assert.ok(reach <= gutter, `at ${w}px the row reaches ${reach}px into a ${gutter}px margin`);
  }
});

test('Today: the value history keeps the full width on an open phone and its counts never overprint', () => {
  for (const w of [920, 960, 1100, 1279]) assert.equal(value('[data-split=full] .cv-analysis', 'grid-template-columns', w), undefined, `two columns at ${w}px`);
  assert.match(css, /@media\(min-width:1280px\)\{[^@]*\[data-split=full\] \.cv-analysis\{grid-template-columns:/);
  for (const w of [680, 960, 1280]) {
    assert.equal(value('.movement-filters', 'flex-wrap', w), 'wrap');
    const flex = rules.filter(r => r.selectors.includes('.movement-filter') && applies(r.widths, w)).map(r => r.body.match(/(?:^|;)\s*flex:\s*([^;]+)/)?.[1]).filter(Boolean).pop();
    assert.equal(flex.trim(), '1 0 auto');
  }
});

test('Back closes Zoom or Compare first and leaves the card underneath open', async () => {
  const source = ['caseStep', 'caseLeave', 'caseDialog', 'goBack'].map(fn).join('');
  assert.ok(fn('goBack') && fn('caseLeave'), 'Back does not know about these windows');
  const world = sheet => {
    const w = { sheet, windows: [], stack: [{ state: null }, ...(sheet ? [{ state: { cvDialog: true } }] : [])], opened: [] };
    w.at = w.stack.length - 1;
    const history = { get state() { return w.stack[w.at].state; }, pushState(state) { w.stack.length = ++w.at; w.stack.push({ state }); }, back() { queueMicrotask(() => { w.at--; w.api.goBack(); }); } };
    const el = () => { const button = {}, on = {}; const d = { open: true, addEventListener(t, f) { on[t] = f; }, querySelector: () => button, close() { if (!d.open) return; d.open = false; queueMicrotask(() => d.onclose && d.onclose()); }, remove() { w.windows = w.windows.filter(x => x !== d); }, button, on }; return d; };
    const document = { body: { appendChild(d) { w.windows.push(d); } }, querySelector: () => w.windows.find(d => d.open) || null, getElementById: () => ({ classList: { contains: () => w.sheet } }) };
    w.api = new Function('history', 'document', 'el', 'esc', 'location', 'dismissDialog', 'var caseNext=null;' + source + ';return {caseDialog,caseLeave,goBack};')(history, document, el, String, { hash: '' }, () => { w.sheet = false; });
    w.back = async () => { history.back(); await new Promise(r => setTimeout(r)); };
    return w;
  };
  for (const sheet of [true, false]) {
    const byBack = world(sheet); byBack.api.caseDialog('Zoom', ''); await byBack.back();
    assert.deepEqual([byBack.windows.length, byBack.sheet, byBack.at], [0, sheet, sheet ? 1 : 0], 'browser Back');
    const byCross = world(sheet); const d = byCross.api.caseDialog('Zoom', ''); d.button.onclick(); d.button.onclick(); await new Promise(r => setTimeout(r));
    assert.deepEqual([byCross.windows.length, byCross.sheet, byCross.at], [0, sheet, sheet ? 1 : 0], 'the close button, tapped twice');
    const next = world(sheet); next.api.caseLeave(next.api.caseDialog('Compare', ''), () => next.opened.push(next.at)); await new Promise(r => setTimeout(r));
    assert.deepEqual([next.windows.length, next.opened], [0, [sheet ? 1 : 0]], 'a card picked in Compare opens once, after the window has gone');
  }
  const plain = world(true); await plain.back();
  assert.equal(plain.sheet, false, 'Back still closes a card sheet on its own');
});

test('a sold card lists only prices saved up to its sale, never later ones', () => {
  assert.ok(fn('pricesUpToSale'), 'every saved price is shown as "before sale"');
  const upTo = new Function('series', fn('pricesUpToSale') + 'return pricesUpToSale;')(c => c.price_series);
  const price_series = [{ d: '2026-02-01', p: 40 }, { d: '2026-03-10', p: 44, c: 1 }, { d: '2026-04-01', p: 90 }];
  assert.deepEqual(upTo({ sold_date: '2026-03-10', price_series }), [{ d: '2026-02-01', v: 40, c: undefined }, { d: '2026-03-10', v: 44, c: 1 }]);
  assert.deepEqual(upTo({ sold_date: '2025-09-01', price_series }), []);
  assert.deepEqual(upTo({ sold_date: '', price_series }), []);
  assert.match(app, /pricesUpToSale\(card\)[\s\S]{0,120}'Saved prices up to the sale'/);
});

test('the build time is shown in New York time and never as a machine timestamp', () => {
  assert.ok(fn('buildStamp'), 'the UTC build date is printed as it is');
  const stamp = new Function(fn('buildStamp') + 'return buildStamp;')(), plain = s => s.replace(/\u202f/g, ' ');
  assert.equal(plain(stamp('Dec 17, 2026 · 02:13 UTC')), 'Dec 16, 2026 · 9:13 PM ET');
  assert.equal(plain(stamp('2026-12-12T14:07:23.080317+00:00')), 'Dec 12, 2026 · 9:07 AM ET');
  assert.equal(stamp('2026-12-12'), 'Dec 12, 2026');
  assert.deepEqual([stamp(undefined), stamp('sometime')], ['', 'sometime']);
  assert.match(app, /function boot\(data\) \{\s+data\.generated = buildStamp\(data\.generated\);/);
  assert.doesNotMatch(app, /esc\(data\.comps_as_of\|\|'Unknown'\)|esc\(\(data\.radar\|\|\{\}\)\.as_of\|\|'Unknown'\)/);
});

test('"Photos first" stays the order of a new installation after it saves a filter', () => {
  const source = app.slice(app.indexOf('  function caseLoad('), app.indexOf('  function caseReset('));
  const open = store => new Function('localStorage', 'toast', source + 'return casePrefs.photos;')({ getItem: k => store[k] ?? null, setItem(k, v) { store[k] = v; } }, () => {});
  const fresh = {};
  assert.equal(open(fresh), true);
  fresh['cv-view-v60'] = JSON.stringify({ sort: 'val-desc' });     // written by the first filter tap
  assert.equal(open(fresh), true);
  assert.equal(open({ 'cv-view-v60': JSON.stringify({ sort: 'gain' }) }), false);   // an older installation keeps its own order
});
