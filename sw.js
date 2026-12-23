/* JDB service worker.
 * Must live in the JDB root (same folder as index.html) so its scope is /JDB/.
 * The build (tools/cache_bust.py) appends the build id to VERSION and ?v=hash to the JS / CSS
 * in PRECACHE_URLS, so every deploy installs a new worker automatically: no manual bump needed.
 */
const VERSION = 'v3-ce65901a88';
const SHELL_CACHE = `jdb-shell-${VERSION}`;   // precached app shell, replaced on each VERSION bump
const RUNTIME_CACHE = 'jdb-runtime';          // everything visited later (pages, data, images), trimmed by size
const MAX_RUNTIME_ENTRIES = 600;

// Cross-origin hosts that are safe to cache. Everything else (GA, Cloudflare Worker
// proxies, ponosgames.com ...) is left alone and goes straight to the network.
const CDN_HOSTS = ['cdn.jsdelivr.net', 'fastly.jsdelivr.net', 'code.jquery.com'];

// Never cached: the build id the pages compare against (see tools/cache_bust.py).
const NO_CACHE_PATHS = ['version.json'];

// Paths are resolved relative to sw.js.
const PRECACHE_URLS = [
  './',
  'offline.html',
  'manifest.webmanifest',
  'static/favicon.ico',
  'static/img/jdb.png',
  'static/css/base/site.css?v=edb60d6d',
  'static/css/home/home.css?v=e11eab3c',
  'static/css/home/index.css?v=5787c0e7',
  'static/css/base/components.css?v=1228e47a',
  'static/css/base/utilities.css?v=ffff2cc6',
  'static/css/theme/news_theme.css?v=a2d44227',
  'static/css/theme/dark.css?v=909b2133',
  'static/css/theme/light.css?v=3d640302',
  'static/dark-mode-toggle/dark-mode-toggle.js?v=26017c29',
  'static/js/home/lang.js?v=1e45e1f5',
  'static/js/home/color_style.js?v=8bc97925',
  'static/dark-mode-toggle/theme-init.js?v=d44b5c66',
  'static/js/lib/jquery-3.7.1.min.js?v=2c872dbe',
  'static/js/home/ga.js?v=dfe73413',
  'static/img/bg.png',
  'static/img/icon/caticon.png',
  'static/img/icon/enemyicon.png',
  'static/img/icon/skdicon.png',
  'static/img/icon/comboicon.png',
  'static/img/icon/annoicon.png',
  'static/img/icon/mapicon.png',
  'static/img/icon/gatyaicon.webp',
  'static/img/icon/gamatotoicon.png',
  'static/img/icon/ototoicon.png',
  'static/img/icon/updateicon.png',
  'static/img/icon/missionicon.png',
  'static/img/icon/labyrinthicon.png',
  'static/img/icon/hiddenicon.png',
  'static/img/icon/icon-192.png',
  'static/img/icon/icon-512.png',
];

self.addEventListener('install', (event) => {
  // Take over right away: JS / CSS / data URLs carry ?v=hash, so an old page and a new worker
  // never mix files from different builds. Pages reload themselves via version.json when stale.
  self.skipWaiting();
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    // allSettled: one missing file must not abort the whole install.
    await Promise.allSettled(
      PRECACHE_URLS.map((u) => cache.add(new Request(u, { cache: 'reload' })))
    );
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith('jdb-shell-') && k !== SHELL_CACHE)
        .map((k) => caches.delete(k))
    );
    // Drop cached HTML pages from older builds: the next visit loads the new HTML (and its new ?v= URLs).
    const runtime = await caches.open(RUNTIME_CACHE);
    const reqs = await runtime.keys();
    await Promise.all(reqs.filter((r) => isPage(new URL(r.url))).map((r) => runtime.delete(r)));
    await self.clients.claim();
  })());
});

function isPage(url) {
  return url.pathname.endsWith('/') || url.pathname.endsWith('.html');
}

// Older pwa.js sends this when the user taps "reload" on the update toast.
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return; // Cache API can't store 206

  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    const scope = new URL(self.registration.scope).pathname;
    if (!url.pathname.startsWith(scope)) return;
    if (NO_CACHE_PATHS.includes(url.pathname.slice(scope.length))) return;
  } else if (!CDN_HOSTS.includes(url.hostname)) {
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(navigateFast(event));
  } else if (req.cache === 'no-store' || req.cache === 'no-cache' || req.cache === 'reload') {
    // The page asked for fresh data (e.g. event schedule sale / gatya / item TSV, changelog.json):
    // go to the network first and only fall back to the cached copy when offline.
    event.respondWith(networkFirst(event));
  } else {
    event.respondWith(staleWhileRevalidate(event));
  }
});

let lastTrim = 0;
async function trim(cache) {
  const now = Date.now();
  if (now - lastTrim < 60000) return; // keys() is slow on big caches: at most once a minute
  lastTrim = now;
  const keys = await cache.keys(); // roughly oldest-first
  const extra = keys.length - MAX_RUNTIME_ENTRIES;
  if (extra > 0) await Promise.all(keys.slice(0, extra).map((k) => cache.delete(k)));
}

function store(event, cache, req, res) {
  if (res.ok || res.type === 'opaque') {
    const copy = res.clone();
    event.waitUntil(cache.put(req, copy).then(() => trim(cache)).catch(() => {}));
  }
}

// HTML pages: answer from cache instantly (no waiting on the network, so the launch
// splash screen disappears as fast as possible) and refresh the copy in the background.
// A new deploy shows up on the next open (or via the "New version" toast in pwa.js).
// Ignores ?cc=...&id=... since the HTML is the same template.
async function navigateFast(event) {
  const req = event.request;
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await caches.match(req, { ignoreSearch: true });

  // no-cache: revalidate with the server (ETag) instead of taking a copy from the HTTP cache,
  // so the background refresh really picks up a new deploy.
  let netReq = req;
  try { netReq = new Request(req, { cache: 'no-cache' }); } catch (e) { /* old browsers: plain fetch */ }
  const network = fetch(netReq).then((res) => { store(event, cache, req, res); return res; });
  network.catch(() => {}); // avoid unhandled rejection when answered from cache

  if (cached) {
    event.waitUntil(network.catch(() => {}));
    return cached;
  }
  try {
    return await network; // very first visit: nothing cached yet
  } catch (err) {
    return (await caches.match('offline.html')) || Response.error();
  }
}

// CSS / JS / images / JSON data: serve from cache instantly, refresh in the background.
async function staleWhileRevalidate(event) {
  const req = event.request;
  const cache = await caches.open(RUNTIME_CACHE);
  // Check the runtime cache first: it holds newer copies than the precached shell.
  const cached = (await cache.match(req)) || (await caches.match(req));

  const update = fetch(req)
    .then((res) => { store(event, cache, req, res); return res; })
    .catch(() => null);

  if (cached) {
    event.waitUntil(update);
    return cached;
  }
  return (await update) || Response.error();
}

// Fresh-data requests: network first, cached copy only when the network fails (offline).
// The cache key has no cache-mode, so this also refreshes the copy staleWhileRevalidate would use.
async function networkFirst(event) {
  const req = event.request;
  const cache = await caches.open(RUNTIME_CACHE);
  try {
    const res = await fetch(req);
    store(event, cache, req, res);
    return res;
  } catch (err) {
    return (await cache.match(req)) || Response.error();
  }
}
