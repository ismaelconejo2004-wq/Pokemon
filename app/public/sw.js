// Service worker de PokéTools: permite usar la web sin conexión e instalarla como app.
// __BUILD__ se sustituye en cada compilación para renovar la caché.
const VERSION = 'poketools-__BUILD__';
const RUNTIME = 'poketools-runtime';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== RUNTIME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const EXTERNAL = /(^|\.)(data\.pkmn\.cc|pkmn\.github\.io|raw\.githubusercontent\.com|play\.pokemonshowdown\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Páginas: primero la red (para tener la última versión) y si no hay conexión, la caché.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put('./index.html', copy));
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // Archivos propios (JS/CSS con hash en el nombre): primero la caché.
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  // Sprites, builds y fuentes: se sirve lo guardado y se actualiza en segundo plano.
  if (EXTERNAL.test(url.hostname)) {
    e.respondWith(caches.open(RUNTIME).then(async cache => {
      const hit = await cache.match(req);
      const net = fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
        return res;
      }).catch(() => hit);
      return hit || net;
    }));
  }
});
