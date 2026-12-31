'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function activateWithCacheNames(names) {
  const deleted = [];
  let activate;
  let claimed = false;
  const self = {
    addEventListener(type, handler) {
      if (type === 'activate') activate = handler;
    },
    clients: {
      claim() { claimed = true; return Promise.resolve(); }
    },
    skipWaiting() { return Promise.resolve(); }
  };
  const caches = {
    keys() { return Promise.resolve(names); },
    delete(name) { deleted.push(name); return Promise.resolve(true); }
  };
  const source = fs.readFileSync(path.join(__dirname, '..', 'docs', 'sw.js'), 'utf8');
  vm.runInNewContext(source, { self, caches, console }, { filename: 'docs/sw.js' });
  assert.equal(typeof activate, 'function');

  let activation;
  activate({ waitUntil(promise) { activation = promise; } });
  await activation;
  return { deleted, claimed };
}

test('Card Vault activation only removes its own stale versioned caches', async () => {
  const { deleted, claimed } = await activateWithCacheNames([
    'card-vault-v74', 'card-vault-v75', 'card-vault-v76', 'card-vault-v77', 'card-vault-v78', 'card-vault-v79', 'card-vault-v80', 'card-vault-v81', 'card-vault-v82',
    'card-vault-fonts', 'sportshub-v392', 'caddiehq-v297',
    'portfolio-v217', 'some-other-cache', 'card-vault-unrelated'
  ]);
  assert.deepEqual(deleted, ['card-vault-v74', 'card-vault-v75', 'card-vault-v76', 'card-vault-v77', 'card-vault-v78', 'card-vault-v79', 'card-vault-v80', 'card-vault-v81']);
  assert.equal(claimed, true);
});

test('Card Vault keeps font, other-app, and current version caches', async () => {
  const { deleted } = await activateWithCacheNames([
    'card-vault-v82', 'card-vault-fonts', 'sportshub-v392', 'user-cache'
  ]);
  assert.deepEqual(deleted, []);
});

// Exercise the real worker handlers against an isolated cache and network.
function offlineHarness() {
  const scope = 'https://vault.example.test/app/';
  const handlers = {};
  const saved = new Map();
  const key = input => new URL(typeof input === 'string' ? input : input.url, scope).href;
  const cache = {
    async addAll(paths) { for (const p of paths) saved.set(key(p), new Response('shell')); },
    async put(input, response) { saved.set(key(input), response.clone()); },
    async match(input) { return saved.get(key(input))?.clone(); }
  };
  const opened = [];
  const caches = { async open(name) { opened.push(name); return cache; } };
  let online;
  const fetch = async request => {
    if (!online) throw Error('Offline');
    return online(key(request));
  };
  const self = {
    registration: { scope },
    addEventListener(type, fn) { handlers[type] = fn; },
    async skipWaiting() {}
  };
  const source = fs.readFileSync(path.join(__dirname, '..', 'docs', 'sw.js'), 'utf8');
  vm.runInNewContext(source, { self, caches, fetch, URL }, { filename: 'docs/sw.js' });
  async function dispatch(type, request) {
    const work = [];
    let reply;
    handlers[type]({ request, respondWith(p) { reply = p; }, waitUntil(p) { work.push(p); } });
    const [response] = await Promise.all([reply, ...work]);
    return response;
  }
  return {
    scope, saved, opened, serve: fn => { online = fn; },
    install: () => dispatch('install'),
    visit: (p, init) => dispatch('fetch', new Request(key(p), init))
  };
}

test('catalog is network-first across changing timestamps, with a single offline key', async () => {
  const h = offlineHarness();
  const seen = [];
  h.serve(url => {
    seen.push(url);
    return Response.json({ cards: [], summary: {}, revision: seen.length });
  });
  await h.install();
  h.serve();
  assert.equal((await (await h.visit('data.json?v=1')).json()).revision, 1);
  h.serve(url => {
    seen.push(url);
    return Response.json({ cards: [], summary: {}, revision: seen.length });
  });
  assert.equal((await (await h.visit('data.json?v=2')).json()).revision, 2);
  assert.equal((await (await h.visit('data.json?v=3')).json()).revision, 3);
  assert.deepEqual(seen, [h.scope+'data.json', h.scope+'data.json?v=2', h.scope+'data.json?v=3']);
  assert.deepEqual([...h.saved.keys()].filter(k => k.includes('data.json')), [h.scope+'data.json']);
  h.serve();
  assert.equal((await (await h.visit('data.json?v=4')).json()).revision, 3);
  assert.deepEqual([...new Set(h.opened)], ['card-vault-v82']);
});

test('unsuccessful, malformed and private responses cannot poison offline data', async () => {
  const h = offlineHarness();
  const good = { cards: [], summary: {}, revision: 'last-good' };
  h.serve(() => Response.json(good));
  await h.visit('data.json?v=12');
  for (const response of [
    new Response('unavailable', { status: 503 }),
    new Response('denied', { status: 403 }),
    new Response('<html>not a catalog</html>'),
    Response.json({ error: 'bad input' }),
    Response.json({ cards: [], summary: {} }, { headers: { 'cache-control': 'private, no-store' } })
  ]) {
    h.serve(() => response);
    assert.equal((await h.visit('data.json?v=13')).status, response.status);
    h.serve();
    assert.deepEqual(await (await h.visit('data.json?v=14')).json(), good);
  }
});

test('opened scans and local fonts work offline, and unrelated requests bypass the worker', async () => {
  const h = offlineHarness();
  await h.install();
  const dir = path.join(__dirname, '..', 'docs', 'type');
  const fonts = fs.readdirSync(dir).filter(name => name.endsWith('.woff'));
  assert.ok(fonts.length > 0);
  for (const font of fonts) assert.equal((await h.visit('type/'+font)).status, 200);
  const photo = 'img/scan.jpg';
  h.serve(() => new Response('scan', { headers: { 'content-type': 'image/jpeg' } }));
  assert.equal(await (await h.visit(photo)).text(), 'scan');
  h.serve(() => new Response('missing', { status: 404 }));
  assert.equal((await h.visit(photo)).status, 404);
  h.serve();
  assert.equal(await (await h.visit(photo)).text(), 'scan');
  assert.equal(await (await h.visit('index.html?u=9')).text(), 'shell');
  await assert.rejects(h.visit('img/unseen.png'), /Offline/);
  assert.equal(await h.visit('../other/data.json'), undefined);
  assert.equal(await h.visit('https://other.example.test/img/scan.jpg'), undefined);
  assert.equal(await h.visit('data.json?private=1'), undefined);
  assert.equal(await h.visit('data.json', { method: 'POST' }), undefined);
  assert.equal(await h.visit('data.json', { headers: { authorization: 'test' } }), undefined);
  assert.deepEqual([...new Set(h.opened)], ['card-vault-v82']);
});
