// ZOSH service worker: the app opens offline and shows the last saved data.
// Network first for everything the site serves, so a visitor online always gets today's
// data; the cache is only a fallback. Libraries and fonts from CDNs are cache first.
// The online page loads its code from app.<hash>.js (the name changes with the content):
// whenever a page is saved, the app file it names is saved with it, and an app file is
// removed only when no saved page names it any more, so a saved page always works offline.
const CACHE = 'zosh-v4';   // v4: drops cached stock and index files that named patterns active today
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const APP = /app\.[0-9a-f]{10}\.js/g;
const isApp = u => /\/app\.[0-9a-f]{10}\.js$/.test(new URL(u).pathname);
const isPage = res => (res.headers.get('content-type') || '').includes('text/html');

// save a page and the app file it names (the app file is fetched only if not saved yet)
async function keepPage(c, req, res) {
  const html = await res.clone().text();
  await c.put(req, res);
  for (const name of new Set(html.match(APP) || [])) {
    const u = new URL(name, req.url || new URL(req, self.location).href).href;
    if (!(await c.match(u))) { try { const r = await fetch(u); if (r.ok) await c.put(u, r); } catch (e) {} }
  }
  await prune(c);
}
// drop app files that no saved page names
async function prune(c) {
  const keys = await c.keys(), used = new Set();
  for (const k of keys) {
    if (isApp(k.url)) continue;
    const r = await c.match(k);
    if (r && isPage(r)) for (const n of ((await r.text()).match(APP) || [])) used.add(n);
  }
  await Promise.all(keys.filter(k => isApp(k.url) && !used.has(new URL(k.url).pathname.split('/').pop())).map(k => c.delete(k)));
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(SHELL.filter(u => u !== './' && u !== './index.html'));
    for (const u of ['./', './index.html']) {
      try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await keepPage(c, new Request(u), r); } catch (e) {}
    }
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const cdn = /(^|\.)(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com)$/.test(url.hostname);
  if (url.origin !== location.origin && !cdn) return;
  // an app file or a versioned font never changes under its name: a saved copy is always right
  if (url.origin === location.origin && (isApp(req.url) || /\/fonts\/[\w.-]+\.v\d+\.woff2$/.test(url.pathname))) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  if (cdn) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {})); }   // copied now: once the page reads it, it is too late
      return res;
    })));
    return;
  }
  e.respondWith(fetch(req).then(res => {
    if (res.ok) {
      const copy = res.clone();
      const save = caches.open(CACHE).then(c => isPage(copy) ? keepPage(c, req, copy) : c.put(req, copy));
      e.waitUntil(save.catch(() => {}));
    }
    return res;
  }).catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('./') .then(h => h || caches.match('./index.html')) : Response.error()))));
});
