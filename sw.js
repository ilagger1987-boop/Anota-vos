/* Anotá vos! suelto — guarda todo para que ande sin internet (las fuentes de Google también, la primera vez que se cargan) */
const CACHE = 'av-solo-v3';
const FILES = ['./', 'core/base.css','core/config.js','core/dates.js','core/games.js','core/setups.js','core/share.js','core/shell.js','core/ui.js','icons/favicon-32.png','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','index.html','js/main.js','js/modes.js','js/screens.js','js/solo.js','js/store.js','manifest.webmanifest','theme.css'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match('./index.html'))));
});
