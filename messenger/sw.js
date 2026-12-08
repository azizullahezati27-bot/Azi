'use strict';
const CACHE_NAME = 'azi-messenger-static-v2';
const STATIC_ASSETS = ['./app.css', './app.js', './manifest.json', './icon.svg'];
const APP_SHELL = ['./index.html', ...STATIC_ASSETS];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => (key === 'azi-gaop-v1' || key.startsWith('azi-messenger-')) && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API requests, authenticated data, signed media, or navigations.
  // Only cache the small, same-origin application assets listed above.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('./index.html')));
    return;
  }

  const assetPath = STATIC_ASSETS.find(path => new URL(path, self.location.href).pathname === url.pathname);
  if (!assetPath) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(request);
      const network = fetch(request).then(response => {
        if (response.ok && response.type === 'basic') cache.put(request, response.clone());
        return response;
      });
      return cached || network;
    })
  );
});
