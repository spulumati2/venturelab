// Pages and code: network first, so updates show right away. If the network is very slow, the saved
// copy is shown instead and the new one is saved for next time. Fonts and icons: cache first.
const CACHE = 'venturelab-v65';
// How long to wait for the network before using the saved copy.
const PATIENCE = 3000;
const FILES = ['./founder.html', './founder.js', './', './index.html', './vc.html', './market.html', './stocks.html', './real.html', './real.js', './paycheck.html', './paycheck.js', './market.js', './stockchart.js', './extras.js', './review.js', './whats-real.html', './account.js', './feedback.js', './back.js', './tour.js', './daily.js', './pro.js', './report.js', './basics.html', './basics.js', './weekly.js', './weekly.json', './coach.js', './challenge.js', './words.js', './class.js', './progress.html', './progress.js', './tools.html', './tools.js', './boot.js', './load.js', './home.js', './scripts/build.mjs', './scripts/headlines.mjs', './home.css', './figures.js', './modes/stocks.js', './modes/bonds.js', './modes/crypto.js', './modes/fx.js', './modes/property.js', './modes/derivatives.js', './modes/learn.js', './theme.js', './theme-init.js', './register.js', './home-tour.js', './home-saves.js', './glossary.js', './switch.js', './styles.css', './config.js', './sheet.js', './data.js', './lessons.js', './mentor.js', './app.js', './manifest.webmanifest', './privacy.html', './terms.html', './share.js', './lang.js', './es.js', './es-names.js', './glossary.html', './teach.html', './assets/icon.svg?v=2', './assets/icon-192.png?v=2', './assets/icon-180.png', './assets/fonts/fraunces-latin-wght-normal.woff2', './assets/fonts/source-sans-3-latin-wght-normal.woff2'];

// Cloudflare redirects page.html to /page, and a redirected response cannot be replayed for a page load.
const plain = res => res.redirected ? new Response(res.body, { status: res.status, headers: res.headers }) : res;

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(c => Promise.all(FILES.map(f => fetch(f, { cache: 'reload' }).then(res => { if (!res.ok) throw new Error(f); return c.put(f, plain(res)); }))))
  .then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('venturelab-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

async function saved(request) {
  const hit = await caches.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const path = new URL(request.url).pathname;
  return (!path.endsWith('/') && await caches.match(path + '.html')) || Response.error();
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const fetched = () => fetch(e.request).then(res => {
    if (res.ok) { const copy = plain(res.clone()); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  });
  if (url.pathname.includes('/assets/')) return e.respondWith(caches.match(e.request).then(hit => hit || fetched()));
  const network = fetched();
  e.waitUntil(network.catch(() => {}));
  e.respondWith(new Promise(done => {
    const slow = setTimeout(() => saved(e.request).then(hit => { if (hit.type !== 'error') done(hit); }), PATIENCE);
    network.then(done, () => saved(e.request).then(done)).finally(() => clearTimeout(slow));
  }));
});
