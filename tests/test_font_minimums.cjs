'use strict';
// Apple HIG: iOS minimum text size is 11pt. No live app file may declare a
// font-size under 11px (CSS, inline style strings in JS/HTML, rem/em/pt too).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const MIN_PX = 11;
const DOCS = path.join(__dirname, '..', 'docs');
const FILES = fs.readdirSync(DOCS).filter((f) => /\.(css|js|html)$/.test(f));

function px(num, unit) {
  const n = parseFloat(num);
  if (unit === 'px') return n;
  if (unit === 'pt') return n * 4 / 3;
  if (unit === 'rem' || unit === 'em') return n * 16;
  return null; // %, vw, cqw ... : relative, needs a px floor (see lowerBound)
}

// Smallest size (px) a font-size value can resolve to, or null when unbounded.
function lowerBound(value) {
  const v = value.trim().toLowerCase();
  let m = v.match(/^clamp\(\s*([\d.]+)(px|pt|rem|em)\b/);
  if (m) return px(m[1], m[2]);
  m = v.match(/^max\((.*)\)$/);
  if (m) {
    const sizes = [...m[1].matchAll(/([\d.]+)(px|pt|rem|em)\b/g)].map((x) => px(x[1], x[2]));
    return sizes.length ? Math.max(...sizes) : null;
  }
  m = v.match(/^([\d.]+)(px|pt|rem|em)\b/);
  if (m) return px(m[1], m[2]);
  return undefined; // keyword / inherit / var(): not a numeric size
}

function declaredSizes(src) {
  const out = [];
  const size = /font-size\s*:\s*([^;}"']+)/g;
  let m;
  while ((m = size.exec(src))) out.push(m[1]);
  // font shorthand: [style] [weight] SIZE[/line-height] family
  const short = /(?:^|[;{\s"'])font\s*:\s*((?:(?:italic|normal|oblique|bold|\d{3})\s+)*)([\d.]+(?:px|pt|rem|em))/g;
  while ((m = short.exec(src))) out.push(m[2]);
  return out;
}

test('no live font-size is under 11px (Apple minimum text size)', () => {
  const bad = [];
  for (const f of FILES) {
    const src = fs.readFileSync(path.join(DOCS, f), 'utf8');
    for (const v of declaredSizes(src)) {
      const lb = lowerBound(v);
      if (lb === undefined) continue;
      if (lb === null || lb < MIN_PX) bad.push(`${f}: font-size ${v.trim()}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('the scan sees the live CSS (guards against a silent no-op)', () => {
  const css = fs.readFileSync(path.join(DOCS, 'vault.css'), 'utf8');
  assert.ok(declaredSizes(css).length > 150);
});
