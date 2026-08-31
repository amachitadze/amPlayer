/**
 * Optimized PWA Service Worker for AvMa Play
 */
const CACHE_NAME = 'avma-play-v2';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  'https://i.postimg.cc/28P4hW7Y/App-icon-Player.png'
];

interface ExtendableEvent extends Event {
  waitUntil(fn: Promise<any>): void;
}

interface FetchEvent extends Event {
  request: Request;
  respondWith(response: Promise<Response> | Response): void;
}

self.addEventListener('install', (event: Event) => {
  const e = event as ExtendableEvent;
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).then(() => {
      // Activate immediately
      return (self as any).skipWaiting();
    })
  );
});

self.addEventListener('activate', (event: Event) => {
  const e = event as ExtendableEvent;
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => {
      return (self as any).clients.claim();
    })
  );
});

self.addEventListener('fetch', (event: Event) => {
  const e = event as FetchEvent;
  const url = new URL(e.request.url);

  // 1. Bypass cache for non-GET, API routes, Audio streaming, and Video chunks
  if (
    e.request.method !== 'GET' ||
    url.pathname.startsWith('/api/') ||
    url.pathname.endsWith('.m3u8') ||
    url.pathname.endsWith('.ts') ||
    url.pathname.endsWith('.aac') ||
    url.pathname.endsWith('.mp3') ||
    url.hostname.includes('youtube.com') ||
    url.hostname.includes('googlevideo.com') ||
    url.hostname.includes('ytimg.com') ||
    url.protocol.startsWith('chrome-extension')
  ) {
    return;
  }

  // 2. Stale-While-Revalidate for static assets & Navigation Fallback
  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      const fetchPromise = fetch(e.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(e.request, responseToCache).catch(() => {});
            });
          }
          return networkResponse;
        })
        .catch(() => cachedResponse || caches.match('/index.html') as Promise<Response>);

      return cachedResponse || fetchPromise;
    })
  );
});

