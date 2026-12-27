// 1Brain PWA Service Worker
// Strategy: Network-First bypassing HTTP cache (cache: 'no-store') so code updates apply immediately.
// Offline fallback: serves cached assets only when the network is unavailable.

const OFFLINE_CACHE = '1brain-offline-fallback-v2';

self.addEventListener('install', () => {
  // Activate immediately without waiting for old tabs to close
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== OFFLINE_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle same-origin GET requests
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always bypass HTTP cache when online so GitHub Pages max-age=600 never serves stale JS/CSS/HTML
  event.respondWith(
    fetch(request.url, { cache: 'no-store', credentials: 'same-origin' })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const copy = networkResponse.clone();
          caches.open(OFFLINE_CACHE).then((cache) => {
            cache.put(request, copy).catch(() => {});
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        // Offline fallback only
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const fallback = await caches.match('./index.html');
          if (fallback) return fallback;
        }
        return new Response('오프라인 상태입니다. 네트워크에 연결한 후 다시 시도해 주세요.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      })
  );
});
