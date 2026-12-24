const CACHE = 'neon-ascendant-static-v3';
const CORE = [
  './', './index.html', './manifest.webmanifest', './src/main.js',
  './src/core/state.js', './src/data/content.js', './src/systems/game.js', './src/systems/online-arena.js',
  './src/systems/world.js', './src/ui/panels.js', './src/ui/styles.css',
  './src/ui/safe-area.css', './assets/icon-192.png', './assets/icon-512.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('neon-ascendant-static-') && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(caches.match(request).then(hit => {
    if (hit) return hit;
    return fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)));
      }
      return response;
    }).catch(() => request.mode === 'navigate' ? caches.match('./index.html') : Response.error());
  }));
});
