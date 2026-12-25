'use strict';
// Guards the short project page and the notes it points to (split on December 24, 2026): the page stays short, the
// rules stay on it word for word, and the moved text is unchanged. Reads notes only, never app code.
// The page is a proposal until Jack says yes: then claude-notes/proposed-page.md becomes CLAUDE.md, and this test guards that.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const DIR = 'claude-notes';
const PROPOSED = DIR + '/proposed-page.md';
const page = read(fs.existsSync(path.join(root, PROPOSED)) ? PROPOSED : 'CLAUDE.md');
const notes = fs.readdirSync(path.join(root, DIR)).filter((f) => f.endsWith('.md') && f !== 'proposed-page.md');
const BUDGET = 25000;
const RULES = [
  "You (Claude) do the merges.**",
  "Always update this CLAUDE.md**",
  "NEVER as a sent .html file.**",
  "**Never commit secrets.**",
  "**Forbidden**: fetching or browser-reading ANY ebay.com page",
  "130point or any other scraped mirror.",
  "No paid data sources. Claude stays the sole Buy Radar publisher.",
  "an estimate never shows as a confirmed profitable buy.",
  "Discovery price cap is NOT a buy ceiling.",
  "Asking/guide prices NEVER become resale estimates.",
  "Never buy, bid, submit an offer, change listings or collection prices from this workflow.",
  "comparison research must still never automatically reprice cards or edit live eBay listings.",
  "Do not publish raw emails, Gmail IDs, buyer names/addresses, order IDs or tokens.",
  "the buyer's name/handle/feedback, order or message details, Gmail IDs.",
  "**No marketplace action**",
  "Never buy, send offers/messages or create/revise live listings from this workflow.",
  "Keep unknown fees/shipping/net profit null, never invent them.",
  "Anything destructive/live is dry-run or confirmation-gated by default."
];

test('the page every chat loads stays short', () => {
  assert.ok(page.length <= BUDGET, `it is ${page.length} characters, the limit is ${BUDGET}. Put release notes and reference text in ${DIR}/.`);
});

test('the rules are on it, word for word', () => {
  const flat = page.replace(/^\s*(?:>\s?)+/gm, '').replace(/\s+/g, ' ');
  for (const r of RULES) assert.ok(flat.includes(r), 'missing rule: ' + r);
});

test('it sends you to every notes file, and every file it names exists', () => {
  const named = new Set((page.match(new RegExp(DIR + '/[a-z-]+\\.md', 'g')) || []).map((x) => x.slice(DIR.length + 1)));
  for (const f of named) assert.ok(notes.includes(f), `it names ${DIR}/${f}, which does not exist`);
  for (const f of notes) assert.ok(page.includes(f), `it does not mention ${f}`);
  for (const f of notes) assert.match(read(`${DIR}/${f}`), /ARCHIVE \/ REFERENCE — not default context/, f);
});

test('the moved text is unchanged: every block in MIGRATION.json still has its hash', () => {
  const m = JSON.parse(read(`${DIR}/MIGRATION.json`));
  let next = 1;
  for (const b of m.blocks) {
    assert.equal(b.origLines[0], next, 'blocks cover the original in order, with no gap and no overlap');
    assert.equal(b.origLines[1] - b.origLines[0] + 1, b.lines);
    next = b.origLines[1] + 1;
    if (b.edited) continue;                                    // changed on purpose in that release
    const lines = read(b.file).split('\n'), at = lines.indexOf(`<!-- original lines ${b.origLines.join('-')} -->`) + 1;
    assert.ok(at > 0, `${b.file}: the marker for original lines ${b.origLines.join('-')} is gone`);
    const hash = crypto.createHash('sha256').update(lines.slice(at, at + b.lines).join('\n')).digest('hex');
    assert.equal(hash, b.sha256, `${b.file}: original lines ${b.origLines.join('-')} changed. If that was on purpose, add "edited": "<release>" to this block in ${DIR}/MIGRATION.json`);
  }
  assert.equal(next, m.sourceLines + 1, 'blocks cover every original line');
});
