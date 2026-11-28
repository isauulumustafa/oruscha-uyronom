const CACHE = 'oruscha-offline-v11-2';
const ROOT = self.registration.scope;
const HOME = new URL('index.html', ROOT).href;
const ASSETS = ['index.html','manifest.webmanifest','icon-192.png','icon-512.png'].map(x => new URL(x, ROOT).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(k => k.startsWith('oruscha-offline-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(ROOT)) return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' && (url.pathname === new URL(ROOT).pathname || url.pathname === new URL(HOME).pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(new Request(req, {cache:'no-cache'}));
        if (response.ok) { await cache.put(HOME, response.clone()); return response; }
      } catch (_) {}
      return (await cache.match(HOME)) || Response.error();
    })());
  } else if (ASSETS.includes(url.href)) {
    event.respondWith((async () => (await caches.open(CACHE)).match(req).then(r => r || fetch(req)))());
  }
});
