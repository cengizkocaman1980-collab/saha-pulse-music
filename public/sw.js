const CACHE_NAME = 'saha-pulse-__BUILD_VERSION__';

const NO_CACHE_PATHS = new Set([
  '/version.json',
  '/sw.js',
  '/manifest.webmanifest',
]);

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      try {
        const freshIndex = await fetch('./index.html', { cache: 'no-store' });
        if (freshIndex.ok) {
          await cache.put('./index.html', freshIndex.clone());
          await cache.put('./', freshIndex);
        }
      } catch {
        // Offline install fallback
      }
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept Vite dev modules or pre-bundled deps
  if (
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/@')
  ) {
    return;
  }

  // Never serve version.json, sw.js, or manifest.webmanifest from cache when online
  if (NO_CACHE_PATHS.has(url.pathname)) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => caches.match(event.request))
    );
    return;
  }

  // Strict Network-First for HTML navigations AND all JS/CSS/media assets:
  // Always pull the latest version from network; fall back to cache ONLY when offline.
  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, copy).catch(() => {});
          });
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (
            event.request.mode === 'navigate' ||
            url.pathname === '/' ||
            url.pathname === '/index.html'
          ) {
            return caches.match('./index.html') || caches.match('/index.html');
          }
          return undefined;
        })
      )
  );
});
