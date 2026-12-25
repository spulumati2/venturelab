// Network first, so updates show up right away. The cache is only for offline use.
const CACHE = 'venturelab-v9';
const FILES = ['./', './index.html', './vc.html', './stocks.html', './real.html', './real.js', './stocks.js', './stocks-data.js', './theme.js', './styles.css', './config.js', './data.js', './lessons.js', './mentor.js', './app.js', './manifest.webmanifest', './assets/icon.svg', './assets/icon-192.png', './assets/fonts/fraunces-latin-wght-normal.woff2', './assets/fonts/inter-latin-wght-normal.woff2', './privacy.html'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('venturelab-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request)));
});
