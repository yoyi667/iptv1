// Service worker ISSACHANEL : le réseau d'abord (catalogue toujours à jour), la copie locale si la connexion manque.
// Les flux vidéo et les services externes ne passent jamais par ce cache.
const VERSION = 'issachanel-1';
const COQUILLE = ['./', 'index.html', 'style.css', 'main.js', 'textes.js', 'manifest.webmanifest', 'data/catalogue.js',
  'assets/img/favicon.svg', 'assets/img/icon-192.png', 'assets/vendor/hls.min.js',
  'assets/fonts/bodoni-moda-latin-400-normal.woff2', 'assets/fonts/bodoni-moda-latin-400-italic.woff2',
  'assets/fonts/jost-latin-400-normal.woff2', 'assets/fonts/jost-latin-500-normal.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(COQUILLE)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(cles => Promise.all(cles.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  // Une seule copie par fichier : on range sans le paramètre de version (?v=...).
  const cle = new Request(u.origin + u.pathname);
  e.respondWith(fetch(req).then(r => {
    if (r.ok) { const copie = r.clone(); caches.open(VERSION).then(c => c.put(cle, copie)); }
    return r;
  }).catch(() => caches.match(cle).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
