/**
 * მარტივი Service Worker საბაზისო PWA ფუნქციონალისთვის
 */
const CACHE_NAME = 'minimalist-player-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json'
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
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', (event: Event) => {
  const e = event as FetchEvent;
  e.respondWith(
    caches.match(e.request)
      .then((response) => response || fetch(e.request))
  );
});
