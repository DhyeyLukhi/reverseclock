const BASE = new URL(self.registration.scope).pathname;
const BUILD_ID = new URL(self.location.href).searchParams.get('build') || 'dev';
const CACHE_NAME = `reverseclock-shell-${BUILD_ID}`;
const CORE_ASSETS = [
  BASE,
  new URL('index.html', self.registration.scope).href,
  new URL('manifest.webmanifest', self.registration.scope).href,
  new URL('icons/icon.svg', self.registration.scope).href,
  new URL(`sounds/default-tick.wav?build=${BUILD_ID}`, self.registration.scope).href,
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(new Request(event.request, { cache: 'no-cache' }));
      if (response.ok && response.type !== 'opaque') {
        try {
          await cache.put(event.request, response.clone());
        } catch (error) {
          console.warn('Could not update the offline cache.', error);
        }
      }
      return response;
    } catch {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      if (event.request.mode === 'navigate') return cache.match(`${BASE}index.html`);
      throw new Error('Resource is unavailable offline.');
    }
  })());
});
