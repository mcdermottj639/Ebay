/* Card Vault service worker. Keep the shell and local type in a versioned
   cache, and refresh the app document, public catalog and card photos online.
   Never intercept unrelated apps, external sources or owner submissions. */
var CACHE = "card-vault-v81";
var SHELL = ["./", "./index.html", "./vault.css?v=81", "./selling.js?v=81", "./charts.js?v=81",
             "./buying.js?v=81", "./movement.js?v=81", "./app.js?v=81", "./manifest.webmanifest?v=81", "./icon.svg?v=81",
             "./type/BarlowCondensed_700Bold.woff", "./type/DMSans_400Regular.woff", "./type/DMSans_700Bold.woff",
             "./type/Fraunces_400Regular.woff", "./type/Fraunces_700Bold.woff"];

async function savePublic(response, key, kind) {
  if (response.status !== 200 || response.redirected ||
      /\b(private|no-store)\b/i.test(response.headers.get("cache-control") || "")) return;
  var type = response.headers.get("content-type") || "";
  if (kind === "catalog") {
    // A captive portal, partial transfer or application error must never
    // replace the last usable offline snapshot.
    var data = await response.clone().json();
    if (!data || !Array.isArray(data.cards) || !data.summary) return;
  } else if (kind === "image" ? !/^image\//i.test(type) : !/^text\/html/i.test(type)) return;
  var cache = await caches.open(CACHE);
  await cache.put(key, response);
}

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(async function (cache) {
    await cache.addAll(SHELL);
    // The first page load may have fetched the catalog before registration.
    var url = new URL("./data.json", self.registration.scope).href;
    try { await savePublic(await fetch(url, { cache: "no-cache" }), url, "catalog"); }
    catch (_) { /* Temporary catalog errors should not prevent a shell update. */ }
    return self.skipWaiting();
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return /^card-vault-v\d+$/.test(k) && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function networkFirst(e, key, kind) {
  // Ship the original online response immediately. Keep the worker alive
  // for the independent cache write, even if the user closes the app.
  var net = fetch(e.request);
  e.waitUntil(net.then(function (res) { return savePublic(res.clone(), key, kind); }).catch(function () {}));
  e.respondWith(net.catch(async function (error) {
    var cached = await (await caches.open(CACHE)).match(key);
    if (cached) return cached;
    throw error;
  }));
}

self.addEventListener("fetch", function (e) {
  var req = e.request, scope = self.registration.scope;
  if (req.method !== "GET" || !req.url.startsWith(scope) || req.headers.has("authorization") || req.headers.has("range")) return;
  // The app keeps "#tab=..." or "#sku=..." in its address. That part never reaches the
  // server, so match without it. Otherwise a reload finds nothing saved while offline.
  var href = req.url.split("#")[0], url = new URL(href), local = href.slice(scope.length).split("?")[0];

  // The timestamp changes on every refresh. Vary the actual network request
  // as before, but keep just one offline copy of the public catalog.
  if (local === "data.json" && (!url.search || /^\?v=\d+$/.test(url.search))) {
    return networkFirst(e, scope + "data.json", "catalog");
  }
  if (local === "" || local === "index.html") {
    return networkFirst(e, scope + "index.html", "document");
  }
  if (/^img\/[\w.-]+\.(?:jpe?g|png|webp|avif)$/i.test(local) && (!url.search || /^\?v=\d+$/.test(url.search))) {
    return networkFirst(e, href, "image");
  }
  if (SHELL.indexOf("./" + href.slice(scope.length)) < 0) return;
  e.respondWith(caches.open(CACHE).then(function (cache) { return cache.match(req); })
    .catch(function () {}).then(function (hit) { return hit || fetch(req); }));
});
